import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import type { ReadableStream } from "node:stream/web";
import { Hono, type Context, type MiddlewareHandler } from "hono";
import { cors } from "hono/cors";
import { streamSSE } from "hono/streaming";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { getConnInfo } from "@hono/node-server/conninfo";
import { FREE_MODELS, modelPlan, rulesPlan, validatePlan, type Step } from "./plan.ts";
import { fakeEditor, filmcraftEditor, type Editor } from "./editor.ts";
import { ensureDirs, MEDIA_ID, saveUpload, sweep, TooLarge, VIDEO_TYPES } from "./files.ts";
import { openStore, type Job, type Store } from "./store.ts";
import { createRunner, type Runner } from "./runner.ts";

export type Deps = {
  store: Store;
  runner: Runner;
  editor: Editor;
  dataDir: string;
  openRouterKey?: string;
  deepSeekKey?: string;
  origins?: string[];
  log?: (o: object) => void;
  maxQueue?: number;
  maxUploadBytes?: number;
};

const MAX_SECONDS = 60;
const AI_SEGMENTS = false; // feature flag: on once the fal adapter exists; until then the planner never offers the tool
const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
const view = (j: Job) => ({
  id: j.id,
  status: j.status,
  progress: j.progress,
  stage: j.stage,
  output: j.output ? `/files/out/${j.output}` : null,
  error: j.error,
});

function clientIp(c: Context) {
  // Last entry: appended by the proxy in front of us; earlier entries are client-supplied and spoofable.
  const fwd = c.req.header("x-forwarded-for")?.split(",").map((s) => s.trim()).filter(Boolean).at(-1);
  if (fwd) return fwd;
  try {
    return getConnInfo(c).remote.address ?? "local";
  } catch {
    return "local";
  }
}

/** Token bucket per client IP. ponytail: in-memory, ceiling: one instance only; move to the database with a second instance. */
function rateLimit(capacity: number, perSecond: number): MiddlewareHandler {
  const buckets = new Map<string, { tokens: number; at: number }>();
  return async (c, next) => {
    const ip = clientIp(c);
    const now = Date.now();
    const b = buckets.get(ip) ?? { tokens: capacity, at: now };
    b.tokens = Math.min(capacity, b.tokens + ((now - b.at) / 1000) * perSecond);
    b.at = now;
    buckets.set(ip, b);
    if (buckets.size > 10_000) {
      const oldest = buckets.keys().next().value;
      if (oldest) buckets.delete(oldest);
    }
    if (b.tokens < 1) {
      c.header("Retry-After", String(Math.ceil((1 - b.tokens) / perSecond)));
      return c.json({ error: "Too many requests. Try again in a moment." }, 429);
    }
    b.tokens -= 1;
    await next();
  };
}

export function createApp(d: Deps) {
  const log = d.log ?? ((o: object) => console.log(JSON.stringify({ t: new Date().toISOString(), ...o })));
  const maxQueue = d.maxQueue ?? 20;
  const maxUploadBytes = d.maxUploadBytes ?? 200 * 1024 * 1024;
  const available = async (steps: Step[]) => {
    const out: Step[] = [];
    for (const s of steps) if (await d.editor.canRun(s)) out.push(s);
    return out;
  };
  let breakerUntil = 0; // circuit breaker: after the model list fails, use rules for a minute instead of waiting on retries

  const app = new Hono();
  app.use(async (c, next) => {
    const t = performance.now();
    await next();
    log({ method: c.req.method, path: c.req.path, status: c.res.status, ms: Math.round(performance.now() - t) });
  });
  app.use(
    cors({
      origin: d.origins?.length ? d.origins : "*",
      allowMethods: ["GET", "POST", "PUT"],
      allowHeaders: ["Content-Type", "Idempotency-Key"],
      exposeHeaders: ["Location"],
      maxAge: 600,
    }),
  );
  app.onError((e, c) => {
    log({ event: "error", path: c.req.path, error: e.message });
    return c.json({ error: "Something went wrong on our side." }, 500);
  });

  app.get("/health", async (c) =>
    c.json({ ok: true, editor: d.editor.name, ready: await d.editor.ready(), queue: d.store.depth(), planner: d.deepSeekKey ? "deepseek" : d.openRouterKey ? "model" : "rules" }),
  );

  app.put("/uploads", rateLimit(10, 10 / 60), async (c) => {
    const ext = VIDEO_TYPES[(c.req.header("content-type") ?? "").split(";")[0]];
    if (!ext) return c.json({ error: "Upload an MP4, MOV or WebM video." }, 415);
    if (Number(c.req.header("content-length") ?? 0) > maxUploadBytes) return c.json({ error: "That video is too large." }, 413);
    if (!c.req.raw.body) return c.json({ error: "The upload was empty." }, 400);
    try {
      const { id, bytes } = await saveUpload(c.req.raw.body as ReadableStream, ext, d.dataDir, maxUploadBytes);
      return c.json({ id, bytes, url: `/files/media/${id}` }, 201);
    } catch (e) {
      if (e instanceof TooLarge) return c.json({ error: "That video is too large." }, 413);
      throw e;
    }
  });

  app.post("/plan", rateLimit(10, 10 / 60), async (c) => {
    const body = (await c.req.json().catch(() => ({}))) as { request?: unknown; seconds?: unknown };
    const request = typeof body.request === "string" ? body.request.trim() : "";
    const seconds = Number(body.seconds);
    if (!request || request.length > 500) return c.json({ error: "Describe the edit in 1 to 500 characters." }, 400);
    if (!(seconds > 0 && seconds <= MAX_SECONDS)) return c.json({ error: `Clips can be up to ${MAX_SECONDS} s.` }, 400);

    const key = sha256(JSON.stringify([request.toLowerCase(), seconds, FREE_MODELS, AI_SEGMENTS, d.deepSeekKey ? "deepseek-chat" : "openrouter"]));
    const skippedLabels = (all: Step[], runnable: Step[]) => all.filter((s) => !runnable.some((r) => r.id === s.id)).map((s) => s.label);
    const hit = d.store.getPlan(key);
    if (hit) {
      const cached = JSON.parse(hit) as { steps: Step[] };
      const steps = await available(cached.steps);
      return c.json({ ...cached, steps, skipped: skippedLabels(cached.steps, steps), cached: true });
    }

    let out: { steps: Step[]; planner: "model" | "rules"; model: string } | undefined;
    // DeepSeek first when its key is set (native tool calling, cheap); OpenRouter's free-model list is the fallback.
    if (d.deepSeekKey) {
      try {
        const p = await modelPlan(request, seconds, {
          ai: AI_SEGMENTS,
          key: d.deepSeekKey,
          endpoint: "https://api.deepseek.com/chat/completions",
          model: "deepseek-chat",
        });
        out = { steps: p.steps, planner: "model", model: p.model };
      } catch (e) {
        log({ event: "planner.fallback", provider: "deepseek", error: e instanceof Error ? e.message : String(e) });
      }
    }
    if (!out && d.openRouterKey && Date.now() >= breakerUntil) {
      try {
        const p = await modelPlan(request, seconds, { ai: AI_SEGMENTS, key: d.openRouterKey });
        out = { steps: p.steps, planner: "model", model: p.model };
      } catch (e) {
        breakerUntil = Date.now() + 60_000;
        log({ event: "planner.fallback", provider: "openrouter", error: e instanceof Error ? e.message : String(e) });
      }
    }
    if (!out) out = { steps: rulesPlan(request, seconds, { ai: AI_SEGMENTS }), planner: "rules", model: "rules" };
    const runnable = await available(out.steps); // drop steps this editor build cannot run (e.g. no Whisper)
    const skipped = skippedLabels(out.steps, runnable);
    out.steps = runnable;
    if (out.planner === "model" && out.steps.length) d.store.setPlan(key, JSON.stringify(out)); // only model plans are worth caching
    return c.json({ ...out, skipped, cached: false });
  });

  app.post("/jobs", rateLimit(20, 20 / 60), async (c) => {
    const idemKey = c.req.header("idempotency-key") ?? "";
    if (idemKey.length < 8 || idemKey.length > 128) return c.json({ error: "Send an Idempotency-Key header." }, 400);
    const body = (await c.req.json().catch(() => ({}))) as { media?: unknown; seconds?: unknown; steps?: unknown };
    const media = typeof body.media === "string" && MEDIA_ID.test(body.media) ? body.media : "";
    if (!media || !existsSync(join(d.dataDir, "media", media))) return c.json({ error: "Upload the video again; it has expired." }, 404);
    const probed = await d.editor.probeSeconds(join(d.dataDir, "media", media));
    if (probed !== undefined && probed > MAX_SECONDS + 0.5) return c.json({ error: `Clips up to ${MAX_SECONDS} s for now. This one is ${Math.round(probed)} s.` }, 422);
    const seconds = probed ?? Math.min(MAX_SECONDS, Number(body.seconds) || MAX_SECONDS);
    const steps = await available(validatePlan(body.steps, seconds, { ai: AI_SEGMENTS })); // the client is not trusted to send a valid plan
    if (steps.length === 0) return c.json({ error: "Pick at least one edit this editor can run, like a trim or a speed change." }, 422);

    const hash = sha256(JSON.stringify([media, steps.map((s) => [s.tool, s.start, s.end, s.value ?? null])]));
    if (d.store.depth() >= maxQueue) {
      c.header("Retry-After", "30");
      return c.json({ error: "The editor is busy. Try again in 30 seconds." }, 503);
    }
    const { job, created } = d.store.createJob({ idemKey, hash, media, steps });
    if (!created && job.hash !== hash) return c.json({ error: "This Idempotency-Key was used with a different request." }, 422);
    if (created) d.runner.kick();
    c.header("Location", `/jobs/${job.id}`);
    return c.json(view(job), created ? 202 : 200);
  });

  app.get("/jobs/:id", (c) => {
    const job = d.store.getJob(c.req.param("id"));
    return job ? c.json(view(job)) : c.json({ error: "No such job." }, 404);
  });

  app.get("/jobs/:id/events", (c) => {
    const id = c.req.param("id");
    const job = d.store.getJob(id);
    if (!job) return c.json({ error: "No such job." }, 404);
    const final = (j: Job) => j.status === "done" || j.status === "failed";
    return streamSSE(c, async (stream) => {
      let chain = Promise.resolve(); // writes go out in order, and the stream closes only after the last one
      await new Promise<void>((resolveStream) => {
        const beat = setInterval(() => void stream.write(": keep-alive\n\n"), 15_000);
        const stop = () => {
          clearInterval(beat);
          d.runner.events.off("job", on);
          resolveStream();
        };
        const push = (j: Job) => {
          chain = chain
            .then(() => stream.writeSSE({ event: final(j) ? j.status : "progress", data: JSON.stringify(view(j)) }))
            .catch(() => {});
          if (final(j)) void chain.then(stop);
        };
        const on = (j: Job | undefined) => j?.id === id && push(j);
        d.runner.events.on("job", on);
        stream.onAbort(stop);
        push(d.store.getJob(id) ?? job); // read after subscribing, so no change can fall between the two
      });
      await chain;
    });
  });

  // Content-addressed files never change, so browsers and CDNs may cache them forever; Range requests are built in.
  app.use(
    "/files/*",
    serveStatic({
      root: d.dataDir,
      rewriteRequestPath: (p) => p.replace(/^\/files/, ""),
      onFound: (_p, c) => void c.header("Cache-Control", "public, max-age=31536000, immutable"),
    }),
  );
  return app;
}

if (import.meta.main) {
  const dataDir = resolve(process.env.DATA_DIR ?? "data");
  await ensureDirs(dataDir);
  const log = (o: object) => console.log(JSON.stringify({ t: new Date().toISOString(), ...o }));
  const store = openStore(join(dataDir, "cutroom.db"));
  const editor = process.env.EDITOR_IMPL === "fake" ? fakeEditor(400) : filmcraftEditor(process.env.FILMCRAFT_BIN ?? "filmcraft-cli", dataDir);
  const runner = createRunner({ store, editor, dataDir, log });
  const requeued = store.requeueRunning(); // crash recovery: a job that was running when we died runs again
  const app = createApp({
    store, runner, editor, dataDir, log,
    openRouterKey: process.env.OPENROUTER_API_KEY || undefined,
    deepSeekKey: process.env.DEEPSEEK_API_KEY || undefined,
    origins: process.env.WEB_ORIGIN?.split(",").map((s) => s.trim()).filter(Boolean),
  });
  const port = Number(process.env.PORT ?? 8787);
  const server = serve({ fetch: app.fetch, port });
  log({ event: "start", port, editor: editor.name, requeued });
  runner.kick();
  const sweeper = setInterval(() => void sweep(dataDir, 24 * 3600_000).then((n) => n && log({ event: "sweep", removed: n })), 3600_000);

  const shutdown = async () => {
    log({ event: "shutdown" });
    clearInterval(sweeper);
    server.close();
    await runner.stop(30_000);
    store.close();
    process.exit(0);
  };
  process.once("SIGTERM", shutdown);
  process.once("SIGINT", shutdown);
}
