import { copyFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import type { Step, Tool } from "./plan.ts";

export type OnProgress = (percent: number, stage: string) => void;
/** The seam between jobs and the thing that renders them; tests and local dev use FakeEditor. */
export type Editor = {
  name: string;
  ready(): Promise<boolean>;
  canRun(step: Step): Promise<boolean>;
  probeSeconds(path: string): Promise<number | undefined>;
  run(input: string, steps: Step[], output: string, onProgress: OnProgress, signal: AbortSignal): Promise<void>;
};

export type Cmd = { id: string; params: Record<string, unknown>; stage: string; weight: number };
const ITEM = "$item"; // replaced by the id file.import returns

/**
 * Compile plan steps into FilmCraft engine commands. Pure, so it is tested without the binary.
 * Steps run in a fixed order whatever order the model listed them in: framing, cuts, captions, speed, export.
 */
export function compile(steps: Step[], input: string, output: string): Cmd[] {
  const get = (t: Tool) => steps.find((s) => s.tool === t);
  const reframe = get("reframe");
  const caption = get("caption");
  const speed = get("speed");
  const trim = get("trim");
  const cmds: Cmd[] = [{ id: "file.import", params: { paths: [input] }, stage: "Importing", weight: 1 }];
  if (reframe) {
    cmds.push(
      { id: "file.newSequence", params: { name: "Edit 9:16", width: 1080, height: 1920 }, stage: "Reframing to 9:16", weight: 1 },
      { id: "timeline.place", params: { item: ITEM }, stage: "Reframing to 9:16", weight: 1 },
      { id: "edit.selectAll", params: {}, stage: "Reframing to 9:16", weight: 0 },
      { id: "clip.scaleToFrameSize", params: {}, stage: "Reframing to 9:16", weight: 1 },
    );
  } else {
    cmds.push({ id: "file.newSequence", params: { name: "Edit", fromItems: [ITEM] }, stage: "Building the timeline", weight: 1 });
  }
  if (get("remove_pauses") || get("remove_fillers") || caption) {
    cmds.push({ id: "transcript.generate", params: { items: [ITEM], model: "whisper-base", language: "auto" }, stage: "Transcribing speech", weight: 6 });
  }
  if (get("remove_pauses")) cmds.push({ id: "transcript.removePauses", params: { minSeconds: 0.6, keepSeconds: 0.15 }, stage: "Cutting dead air", weight: 1 });
  if (get("remove_fillers")) cmds.push({ id: "transcript.removeFillers", params: {}, stage: "Removing filler words", weight: 1 });
  if (caption) cmds.push({ id: "transcript.createCaptions", params: { maxChars: 32, lines: 1 }, stage: "Laying out captions", weight: 1 });
  if (speed) {
    cmds.push(
      { id: "edit.selectAll", params: {}, stage: "Changing speed", weight: 0 },
      { id: "clip.speedDuration", params: { speed: speed.value, ripple: true }, stage: "Changing speed", weight: 1 },
    );
  }
  const range = trim ? { range: "custom", startSeconds: trim.start, endSeconds: trim.end } : { range: "entire" };
  cmds.push({
    id: "file.exportMedia",
    params: { path: output, format: "h264", burnCaptions: Boolean(caption), wait: true, ...range },
    stage: "Exporting MP4",
    weight: 10,
  });
  return cmds;
}

const substitute = (params: Record<string, unknown>, item: unknown) =>
  JSON.parse(JSON.stringify(params), (_k, v) => (v === ITEM ? item : v)) as Record<string, unknown>;

const textOf = (res: { content?: unknown }) =>
  (Array.isArray(res.content) ? res.content : []).map((c: { type?: string; text?: string }) => (c.type === "text" ? c.text : "")).join("");

function itemFrom(result: unknown): unknown {
  const r = result as Record<string, unknown> | null;
  const list = (r?.items ?? r?.imported ?? r?.ids) as unknown[] | undefined;
  const first = Array.isArray(list) ? list[0] : r?.item ?? r?.id;
  return typeof first === "object" && first ? (first as { id?: unknown }).id : first;
}

/** Runs each job in its own `filmcraft-cli mcp --headless` session; export progress arrives as MCP progress notifications. */
export function filmcraftEditor(bin: string, dataDir: string): Editor {
  let available: Set<string> | undefined;
  let transcript: boolean | undefined;
  const load = async () => {
    if (!available) {
      const { stdout } = await promisify(execFile)(bin, ["commands", "--json"], { timeout: 15_000, maxBuffer: 16 * 1024 * 1024 });
      available = new Set((JSON.parse(stdout) as Array<{ id: string }>).map((c) => c.id));
    }
    return available;
  };
  // `commands --json` lists transcript commands even in builds without Whisper; this flag tells the truth.
  const canTranscribe = async () => {
    if (transcript === undefined) {
      try {
        const { stdout } = await promisify(execFile)(bin, ["exec", "transcript.models"], { timeout: 15_000, maxBuffer: 1024 * 1024 });
        transcript = Boolean((JSON.parse(stdout) as { available?: boolean }).available);
      } catch {
        transcript = false;
      }
    }
    return transcript;
  };
  return {
    name: "filmcraft",
    async ready() {
      try {
        await load();
        return true;
      } catch {
        return false;
      }
    },
    async canRun(step) {
      const cmds = await load();
      const compiled = compile([step], "/in.mp4", "/out.mp4");
      if (!compiled.every((c) => cmds.has(c.id))) return false;
      return !compiled.some((c) => c.id.startsWith("transcript.")) || (await canTranscribe());
    },
    async probeSeconds(path) {
      try {
        const { stdout } = await promisify(execFile)(bin, ["probe", path], { timeout: 30_000, maxBuffer: 1024 * 1024 });
        const ticks = (JSON.parse(stdout) as { duration?: number }).duration;
        // 254,016,000,000 ticks per second (docs/agents.md time base).
        return typeof ticks === "number" && ticks > 0 ? ticks / 254_016_000_000 : undefined;
      } catch {
        return undefined;
      }
    },
    async run(input, steps, output, onProgress, signal) {
      const cmds = compile(steps, input, output);
      const total = cmds.reduce((n, c) => n + c.weight, 0);
      const client = new Client({ name: "cutroom-worker", version: "1.0.0" });
      // v0.21.0: plain `mcp` is the headless in-process session; `--headless` is no longer a CLI flag.
      await client.connect(new StdioClientTransport({ command: bin, args: ["mcp"], cwd: dataDir, stderr: "inherit" }));
      try {
        let done = 0;
        let item: unknown;
        for (const cmd of cmds) {
          signal.throwIfAborted();
          const base = (done / total) * 100;
          const span = (cmd.weight / total) * 100;
          onProgress(Math.round(base), cmd.stage);
          const res = await client.callTool(
            { name: "command_run", arguments: { id: cmd.id, params: substitute(cmd.params, item) } },
            {
              signal,
              timeout: 120_000,
              resetTimeoutOnProgress: true,
              onprogress: (p) => p.total && onProgress(Math.round(base + (span * p.progress) / p.total), cmd.stage),
            },
          );
          if (res.isError) throw new Error(`${cmd.id}: ${textOf(res)}`);
          if (cmd.id === "file.import") {
            item = itemFrom(JSON.parse(textOf(res) || "null"));
            if (item === undefined) throw new Error("file.import returned no item id");
          }
          done += cmd.weight;
        }
      } finally {
        await client.close();
      }
    },
  };
}

/** Copies the input and walks the compiled stages, so queue, SSE and storage can be exercised without the binary. */
export function fakeEditor(msPerStage = 150): Editor {
  return {
    name: "fake",
    ready: async () => true,
    canRun: async () => true,
    probeSeconds: async () => undefined,
    async run(input, steps, output, onProgress, signal) {
      const cmds = compile(steps, input, output);
      for (const [i, cmd] of cmds.entries()) {
        signal.throwIfAborted();
        onProgress(Math.round((i / cmds.length) * 100), cmd.stage);
        await new Promise((r) => setTimeout(r, msPerStage));
      }
      await copyFile(input, output);
    },
  };
}
