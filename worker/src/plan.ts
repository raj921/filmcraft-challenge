import { retry, HttpError } from "./retry.ts";

// The only tools a plan may use. Each one compiles to allow-listed FilmCraft commands in editor.ts.
export const TOOLS = ["reframe", "remove_pauses", "remove_fillers", "speed", "ai_edit_segment", "caption", "trim"] as const;
export type Tool = (typeof TOOLS)[number];
export type Step = { id: string; tool: Tool; label: string; start: number; end: number; cost: number; value?: number };

export const MAX_STEPS = 8;
export const MAX_AI_SECONDS = 10;
export const AI_PER_SECOND = 0.1; // fal Wan 2.7 edit-video, USD per output second
const SPEED = { min: 25, max: 400 }; // percent, the range clip.speedDuration accepts without artefacts

const DEFAULT_LABEL: Record<Tool, string> = {
  reframe: "Reframe to 9:16",
  remove_pauses: "Cut dead air",
  remove_fillers: "Remove filler words",
  speed: "Change speed",
  ai_edit_segment: "Change this part with AI",
  caption: "Add burned-in captions",
  trim: "Trim",
};

/**
 * Trust boundary for anything a model, a client or the rules produce.
 * Invariants (property-tested): known tool, 0 <= start < end <= seconds, AI segments <= 10 s and only when enabled,
 * one step per tool except AI segments, at most 8 steps, cost computed here and never taken from input.
 */
export function validatePlan(raw: unknown, seconds: number, opts: { ai: boolean }): Step[] {
  if (!Array.isArray(raw)) return [];
  const steps: Step[] = [];
  const seen = new Set<string>();
  for (const r of raw) {
    if (steps.length === MAX_STEPS) break;
    if (!r || typeof r !== "object") continue;
    const { tool, start, end, label, value } = r as Record<string, unknown>;
    if (typeof tool !== "string" || !(TOOLS as readonly string[]).includes(tool)) continue;
    const t = tool as Tool;
    if (t === "ai_edit_segment" && !opts.ai) continue;
    if (t !== "ai_edit_segment" && seen.has(t)) continue;
    // round before checking, so a range that rounds to nothing (0..5e-324) is rejected, not emitted as 0..0
    const s = round(typeof start === "number" && Number.isFinite(start) ? Math.max(0, start) : 0);
    const e = round(typeof end === "number" && Number.isFinite(end) ? Math.min(seconds, end) : seconds);
    if (!(s < e)) continue;
    if (t === "ai_edit_segment" && e - s > MAX_AI_SECONDS) continue;
    if (t === "trim" && s === 0 && e === seconds) continue; // a trim that keeps everything is no step
    const step: Step = {
      id: `${t}-${steps.length}`,
      tool: t,
      label: typeof label === "string" && label.trim() ? label.trim().slice(0, 80) : DEFAULT_LABEL[t],
      start: s,
      end: e,
      cost: t === "ai_edit_segment" ? round((e - s) * AI_PER_SECOND) : 0,
    };
    if (t === "speed") {
      if (typeof value !== "number" || !Number.isFinite(value)) continue;
      step.value = Math.min(SPEED.max, Math.max(SPEED.min, Math.round(value)));
    }
    seen.add(t);
    steps.push(step);
  }
  return steps;
}

const round = (n: number) => Math.round(n * 100) / 100;

/** Deterministic planner: answers when no model key is set, the free quota is spent, or every model fails. */
export function rulesPlan(request: string, seconds: number, opts: { ai: boolean }): Step[] {
  const r = request.toLowerCase();
  const target = Number(r.match(/(\d+(?:\.\d+)?)\s*(s\b|sec|second)/)?.[1] ?? 0);
  const raw: Array<Partial<Step>> = [];
  if (/9:16|vertical|reel|tiktok|short/.test(r)) raw.push({ tool: "reframe" });
  if (/dead air|pause|silence|tighten/.test(r)) raw.push({ tool: "remove_pauses" });
  if (/\bum+\b|\buh+\b|filler/.test(r)) raw.push({ tool: "remove_fillers" });
  const speed = r.match(/(\d+(?:\.\d+)?)\s*x\b/);
  if (speed) raw.push({ tool: "speed", value: Number(speed[1]) * 100, label: `Play at ${speed[1]}x` });
  if (/hook|opening|first (3|three) s/.test(r)) raw.push({ tool: "ai_edit_segment", start: 0, end: 3, label: "Rework the opening hook" });
  if (/caption|subtitle/.test(r)) raw.push({ tool: "caption" });
  if (target > 0 && target < seconds) raw.push({ tool: "trim", start: 0, end: target, label: `Keep the first ${target} s` });
  return validatePlan(raw, seconds, opts);
}

export const FREE_MODELS = [
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "google/gemma-4-31b-it:free",
  "google/gemma-4-26b-a4b-it:free",
];

const SYSTEM = `You plan video edits. Call submit_plan once with the smallest list of steps that does what the user asks.
Tools:
- reframe: make the video vertical 9:16.
- remove_pauses: cut dead air and long silences.
- remove_fillers: cut filler words (um, uh).
- speed: change playback speed; value is percent (200 = 2x).
- caption: burn captions from the speech.
- trim: keep only start..end seconds of the edited result.
- ai_edit_segment: regenerate start..end (at most 10 s) with a video model; only when cuts cannot do it.
Times are seconds from the start of the clip. Never invent steps the user did not ask for.`;

function planTool(ai: boolean) {
  const tools = TOOLS.filter((t) => ai || t !== "ai_edit_segment");
  return {
    type: "function",
    function: {
      name: "submit_plan",
      description: "Submit the edit plan.",
      parameters: {
        type: "object",
        required: ["steps"],
        properties: {
          steps: {
            type: "array",
            maxItems: MAX_STEPS,
            items: {
              type: "object",
              required: ["tool", "label"],
              properties: {
                tool: { type: "string", enum: tools },
                label: { type: "string", description: "Short imperative, under 8 words." },
                start: { type: "number" },
                end: { type: "number" },
                value: { type: "number" },
              },
            },
          },
        },
      },
    },
  };
}

export type ModelPlan = { steps: Step[]; model: string };

/**
 * One chat-completions call with the forced submit_plan tool.
 * Default target is OpenRouter (`models` list falls through on errors); pass `endpoint`+`model`
 * for a direct provider such as DeepSeek (`deepseek-chat`), which is the preferred planner when its key is set.
 */
export async function modelPlan(
  request: string,
  seconds: number,
  opts: {
    ai: boolean;
    key: string;
    models?: string[];
    endpoint?: string;
    model?: string;
    fetch?: typeof fetch;
    sleep?: (ms: number) => Promise<void>;
  },
): Promise<ModelPlan> {
  const doFetch = opts.fetch ?? fetch;
  const body = JSON.stringify({
    ...(opts.model ? { model: opts.model } : { models: opts.models ?? FREE_MODELS }),
    messages: [
      { role: "system", content: SYSTEM },
      { role: "user", content: `Clip length: ${seconds} s.\nRequest: ${request.slice(0, 500)}` },
    ],
    tools: [planTool(opts.ai)],
    tool_choice: { type: "function", function: { name: "submit_plan" } },
    temperature: 0,
  });
  const json = await retry(
    async () => {
      const res = await doFetch(opts.endpoint ?? "https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${opts.key}`, "Content-Type": "application/json" },
        body,
        signal: AbortSignal.timeout(25_000),
      });
      if (!res.ok) throw new HttpError(res.status, await res.text(), Number(res.headers.get("retry-after")) || undefined);
      return (await res.json()) as { model?: string; choices?: Array<{ message?: { tool_calls?: Array<{ function?: { arguments?: string } }> } }> };
    },
    { sleep: opts.sleep },
  );
  const args = json.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
  if (!args) throw new Error("model returned no submit_plan call");
  const steps = validatePlan((JSON.parse(args) as { steps?: unknown }).steps, seconds, opts);
  if (steps.length === 0) throw new Error("model plan had no valid steps");
  return { steps, model: json.model ?? "unknown" };
}
