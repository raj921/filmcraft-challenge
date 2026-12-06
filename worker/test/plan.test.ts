import { test } from "node:test";
import assert from "node:assert/strict";
import fc from "fast-check";
import { MAX_AI_SECONDS, MAX_STEPS, TOOLS, modelPlan, rulesPlan, validatePlan } from "../src/plan.ts";
import { compile } from "../src/editor.ts";
import { HttpError, retry } from "../src/retry.ts";

const rawStep = fc.record(
  {
    tool: fc.oneof(fc.constantFrom(...TOOLS), fc.string()),
    start: fc.oneof(fc.double(), fc.integer({ min: -10, max: 120 }), fc.constant(undefined)),
    end: fc.oneof(fc.double(), fc.integer({ min: -10, max: 120 }), fc.constant(undefined)),
    label: fc.oneof(fc.string(), fc.constant(undefined)),
    value: fc.oneof(fc.double(), fc.integer({ min: -100, max: 1000 }), fc.constant(undefined)),
    cost: fc.double(), // input cost must be ignored
  },
  { requiredKeys: [] },
);
const anyPlan = fc.oneof(fc.array(fc.oneof(rawStep, fc.anything())), fc.anything());
const seconds = fc.integer({ min: 1, max: 60 });

test("validatePlan holds its invariants for any input", () => {
  fc.assert(
    fc.property(anyPlan, seconds, fc.boolean(), (raw, secs, ai) => {
      const steps = validatePlan(raw, secs, { ai });
      assert.ok(steps.length <= MAX_STEPS);
      const single = steps.filter((s) => s.tool !== "ai_edit_segment").map((s) => s.tool);
      assert.equal(new Set(single).size, single.length, "one step per tool");
      for (const s of steps) {
        assert.ok((TOOLS as readonly string[]).includes(s.tool));
        assert.ok(0 <= s.start && s.start < s.end && s.end <= secs, `range ${s.start}..${s.end} of ${secs}`);
        assert.ok(s.label.length > 0 && s.label.length <= 80);
        if (s.tool === "ai_edit_segment") {
          assert.ok(ai, "AI segments only when enabled");
          assert.ok(s.end - s.start <= MAX_AI_SECONDS);
          assert.ok(s.cost > 0);
        } else assert.equal(s.cost, 0, "cost comes from the server, never the input");
        if (s.tool === "speed") assert.ok(s.value! >= 25 && s.value! <= 400);
      }
    }),
  );
});

test("validatePlan is idempotent: a valid plan passes through unchanged", () => {
  fc.assert(
    fc.property(anyPlan, seconds, fc.boolean(), (raw, secs, ai) => {
      const once = validatePlan(raw, secs, { ai });
      assert.deepEqual(validatePlan(once, secs, { ai }), once);
    }),
  );
});

test("rulesPlan always returns a valid plan", () => {
  fc.assert(
    fc.property(fc.string(), seconds, (req, secs) => {
      const steps = rulesPlan(req, secs, { ai: false });
      assert.deepEqual(validatePlan(steps, secs, { ai: false }), steps);
    }),
  );
  const steps = rulesPlan("Cut the dead air, make it 15 seconds, add captions", 24, { ai: false });
  assert.deepEqual(steps.map((s) => s.tool), ["remove_pauses", "caption", "trim"]);
  assert.equal(steps.at(-1)!.end, 15);
});

test("compile reaches only allow-listed FilmCraft commands and always ends with one export", () => {
  const allowed = new Set([
    "file.import", "file.newSequence", "timeline.place", "edit.selectAll", "clip.scaleToFrameSize", "transcript.generate",
    "transcript.removePauses", "transcript.removeFillers", "transcript.createCaptions", "clip.speedDuration", "file.exportMedia",
  ]);
  fc.assert(
    fc.property(anyPlan, seconds, (raw, secs) => {
      const cmds = compile(validatePlan(raw, secs, { ai: false }), "/in.mp4", "/out.mp4");
      for (const c of cmds) assert.ok(allowed.has(c.id), c.id);
      assert.equal(cmds[0].id, "file.import");
      assert.equal(cmds.filter((c) => c.id === "file.exportMedia").length, 1);
      assert.equal(cmds.at(-1)!.id, "file.exportMedia");
      assert.equal(cmds.filter((c) => c.id === "transcript.generate").length <= 1, true);
    }),
  );
  const exp = compile(rulesPlan("captions, 10 s", 24, { ai: false }), "/in.mp4", "/o.mp4").at(-1)!;
  assert.deepEqual(exp.params, { path: "/o.mp4", format: "h264", burnCaptions: true, wait: true, range: "custom", startSeconds: 0, endSeconds: 10 });
});

test("modelPlan validates the model's tool call and reports which model answered", async () => {
  const fake = async () =>
    Response.json({
      model: "google/gemma-4-31b-it:free",
      choices: [{ message: { tool_calls: [{ function: { arguments: JSON.stringify({ steps: [
        { tool: "remove_pauses", label: "Cut dead air" },
        { tool: "rm -rf", label: "evil" },
        { tool: "trim", start: 0, end: 999 },
      ] }) } }] } }],
    });
  const p = await modelPlan("tighten", 20, { ai: false, key: "k", fetch: fake as typeof fetch });
  assert.equal(p.model, "google/gemma-4-31b-it:free");
  assert.deepEqual(p.steps.map((s) => s.tool), ["remove_pauses"]); // unknown tool dropped; trim to the full clip is no step
});

test("modelPlan can target DeepSeek's endpoint with a single model", async () => {
  let url = "";
  let sent: { model?: string; models?: unknown } = {};
  const fake = async (u: string, init?: RequestInit) => {
    url = u;
    sent = JSON.parse(String(init?.body ?? "{}"));
    return Response.json({
      model: "deepseek-chat",
      choices: [{ message: { tool_calls: [{ function: { arguments: JSON.stringify({ steps: [{ tool: "caption", label: "Add captions" }] }) } }] } }],
    });
  };
  const p = await modelPlan("add captions please", 20, {
    ai: false,
    key: "k",
    fetch: fake as typeof fetch,
    endpoint: "https://api.deepseek.com/chat/completions",
    model: "deepseek-chat",
  });
  assert.equal(url, "https://api.deepseek.com/chat/completions");
  assert.equal(sent.model, "deepseek-chat");
  assert.equal(sent.models, undefined);
  assert.deepEqual(p.steps.map((s) => s.tool), ["caption"]);
});

test("retry backs off on 429/5xx with jitter and gives up on 4xx", async () => {
  const waits: number[] = [];
  const sleep = async (ms: number) => void waits.push(ms);
  let n = 0;
  const ok = await retry(async () => { if (n++ < 2) throw new HttpError(503, "busy"); return "ok"; }, { sleep });
  assert.equal(ok, "ok");
  assert.equal(waits.length, 2);
  assert.ok(waits.every((w) => w >= 0 && w <= 8000));
  let calls = 0;
  await assert.rejects(retry(async () => { calls++; throw new HttpError(400, "bad"); }, { sleep }));
  assert.equal(calls, 1);
});
