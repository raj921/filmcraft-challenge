import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createApp } from "../src/server.ts";
import { openStore } from "../src/store.ts";
import { createRunner } from "../src/runner.ts";
import { fakeEditor } from "../src/editor.ts";
import { ensureDirs } from "../src/files.ts";
import type { Step } from "../src/plan.ts";

async function setup(t: { after: (fn: () => Promise<void>) => void }, editor = fakeEditor(5)) {
  const dataDir = await mkdtemp(join(tmpdir(), "cutroom-"));
  await ensureDirs(dataDir);
  const store = openStore(join(dataDir, "db.sqlite"));
  const log = () => {};
  const runner = createRunner({ store, editor, dataDir, log });
  const app = createApp({ store, runner, editor, dataDir, log });
  t.after(async () => {
    await runner.stop(0);
    store.close();
    await rm(dataDir, { recursive: true, force: true });
  });
  return { app, store };
}

const video = new Uint8Array(4096).map((_, i) => i % 251);
const upload = (app: Awaited<ReturnType<typeof setup>>["app"]) =>
  app.request("/uploads", { method: "PUT", headers: { "Content-Type": "video/mp4" }, body: video });
const steps = [{ tool: "remove_pauses", label: "Cut dead air" }, { tool: "trim", start: 0, end: 5 }];
const post = (app: Awaited<ReturnType<typeof setup>>["app"], key: string, body: object) =>
  app.request("/jobs", { method: "POST", headers: { "Content-Type": "application/json", "Idempotency-Key": key }, body: JSON.stringify(body) });

async function untilDone(app: Awaited<ReturnType<typeof setup>>["app"], id: string) {
  for (let i = 0; i < 200; i++) {
    const j = await (await app.request(`/jobs/${id}`)).json();
    if (j.status === "done" || j.status === "failed") return j;
    await new Promise((r) => setTimeout(r, 10));
  }
  throw new Error("job never finished");
}

test("uploads are content-addressed and type-checked", async (t) => {
  const { app } = await setup(t);
  const a = await (await upload(app)).json();
  const b = await (await upload(app)).json();
  assert.match(a.id, /^[a-f0-9]{64}\.mp4$/);
  assert.equal(a.id, b.id);
  const bad = await app.request("/uploads", { method: "PUT", headers: { "Content-Type": "text/plain" }, body: "x" });
  assert.equal(bad.status, 415);
  const served = await app.request(a.url, { headers: { Range: "bytes=0-99" } });
  assert.equal(served.status, 206);
  assert.equal((await served.arrayBuffer()).byteLength, 100);
});

test("the same Idempotency-Key never starts a second job; a different body with it is refused", async (t) => {
  const { app } = await setup(t);
  const { id: media } = await (await upload(app)).json();
  const first = await post(app, "key-12345678", { media, seconds: 20, steps });
  assert.equal(first.status, 202);
  const job = await first.json();
  const again = await post(app, "key-12345678", { media, seconds: 20, steps });
  assert.equal(again.status, 200);
  assert.equal((await again.json()).id, job.id);
  const clash = await post(app, "key-12345678", { media, seconds: 20, steps: [{ tool: "caption" }] });
  assert.equal(clash.status, 422);
  const done = await untilDone(app, job.id);
  assert.equal(done.status, "done");
  assert.match(done.output, /^\/files\/out\/[a-f0-9]{32}\.mp4$/);
  assert.equal((await app.request(done.output)).status, 200);
});

test("the client cannot smuggle commands or bad ranges past validation", async (t) => {
  const { app } = await setup(t);
  const { id: media } = await (await upload(app)).json();
  const res = await post(app, "key-evil-0001", { media, seconds: 20, steps: [{ tool: "file.delete" }, { tool: "trim", start: 9, end: 3 }] });
  assert.equal(res.status, 422);
  const missing = await post(app, "key-evil-0002", { media: "../../etc/passwd", seconds: 20, steps });
  assert.equal(missing.status, 404);
  assert.equal((await post(app, "", { media, steps })).status, 400);
});

test("SSE streams progress and ends with done; identical work is memoized", async (t) => {
  const { app } = await setup(t);
  const { id: media } = await (await upload(app)).json();
  const job = await (await post(app, "key-sse-00001", { media, seconds: 20, steps })).json();
  const res = await app.request(`/jobs/${job.id}/events`);
  assert.equal(res.headers.get("content-type"), "text/event-stream");
  const text = await res.text(); // the stream closes itself after `done`
  const events = [...text.matchAll(/^event: (\w+)$/gm)].map((m) => m[1]);
  assert.ok(events.includes("progress"));
  assert.equal(events.at(-1), "done");
  assert.match(text, /Cutting dead air|Exporting MP4/);

  const twin = await (await post(app, "key-sse-00002", { media, seconds: 20, steps })).json();
  const done = await untilDone(app, twin.id);
  assert.equal(done.output, (await untilDone(app, job.id)).output, "same media + steps reuse the render");
});

test("plan falls back to rules without a model key", async (t) => {
  const { app } = await setup(t);
  const res = await app.request("/plan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ request: "Cut the dead air, make it 15 seconds, add captions", seconds: 24 }),
  });
  const p = await res.json();
  assert.equal(p.planner, "rules");
  assert.deepEqual(p.steps.map((s: { tool: string }) => s.tool), ["remove_pauses", "caption", "trim"]);
  assert.equal((await app.request("/plan", { method: "POST", body: "{}" })).status, 400);
});

test("a plan never offers a step the editor cannot run", async (t) => {
  const limited = { ...fakeEditor(5), canRun: async (s: Step) => s.tool === "trim" };
  const { app } = await setup(t, limited);
  const p = await (await app.request("/plan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ request: "Cut the dead air, make it 15 seconds, add captions", seconds: 24 }),
  })).json();
  assert.deepEqual(p.steps.map((s: Step) => s.tool), ["trim"]);
  assert.deepEqual(p.skipped, ["Cut dead air", "Add burned-in captions"]);
  const { id: media } = await (await upload(app)).json();
  const refused = await post(app, "key-limited-01", { media, seconds: 24, steps: [{ tool: "caption" }] });
  assert.equal(refused.status, 422);
});

test("rate limit answers 429 with Retry-After", async (t) => {
  const { app } = await setup(t);
  const hit = () => app.request("/plan", { method: "POST", headers: { "X-Forwarded-For": "1.2.3.4" }, body: JSON.stringify({ request: "captions", seconds: 10 }) });
  for (let i = 0; i < 10; i++) assert.equal((await hit()).status, 200);
  const limited = await hit();
  assert.equal(limited.status, 429);
  assert.ok(Number(limited.headers.get("retry-after")) > 0);
  const spoofed = await app.request("/plan", {
    method: "POST",
    headers: { "X-Forwarded-For": "9.9.9.9, 1.2.3.4" },
    body: JSON.stringify({ request: "captions", seconds: 10 }),
  });
  assert.equal(spoofed.status, 429, "a spoofed first X-Forwarded-For entry must not bypass the limit");
});

test("a clip longer than the limit is refused on the server's own measurement", async (t) => {
  const long = { ...fakeEditor(5), probeSeconds: async () => 90 };
  const { app } = await setup(t, long);
  const { id: media } = await (await upload(app)).json();
  assert.equal((await post(app, "key-too-long-1", { media, seconds: 20, steps })).status, 422);
});
