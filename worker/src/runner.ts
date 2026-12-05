import { EventEmitter } from "node:events";
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Editor } from "./editor.ts";
import type { Job, Store } from "./store.ts";

/**
 * Queue-based load leveling: jobs are rows in SQLite, and one render runs at a time because an export uses every core.
 * Listeners on `events` ("job") get every state change; the SSE route forwards them.
 */
export function createRunner(deps: { store: Store; editor: Editor; dataDir: string; log: (o: object) => void }) {
  const { store, editor, dataDir, log } = deps;
  const events = new EventEmitter().setMaxListeners(0);
  const emit = (id: string) => events.emit("job", store.getJob(id));
  let busy = false;
  let stopping = false;
  let current: AbortController | undefined;
  let idle: Promise<void> = Promise.resolve();

  async function runOne(job: Job) {
    emit(job.id);
    const started = Date.now();
    const memo = store.getOutput(job.hash);
    if (memo && existsSync(join(dataDir, "out", memo))) {
      store.finish(job.id, { status: "done", output: memo }); // the same media and steps rendered before
      log({ event: "job.done", id: job.id, memo: true, ms: Date.now() - started });
      return emit(job.id);
    }
    const file = `${job.hash.slice(0, 32)}.mp4`;
    current = new AbortController();
    let last = "";
    try {
      await editor.run(
        join(dataDir, "media", job.media),
        job.steps,
        join(dataDir, "out", file),
        (percent, stage) => {
          const p = Math.min(99, Math.max(0, percent));
          if (`${p}|${stage}` === last) return; // write and push only real changes
          last = `${p}|${stage}`;
          store.setProgress(job.id, p, stage);
          emit(job.id);
        },
        current.signal,
      );
      store.setOutput(job.hash, file);
      store.finish(job.id, { status: "done", output: file });
      log({ event: "job.done", id: job.id, ms: Date.now() - started });
    } catch (e) {
      if (stopping && current.signal.aborted) return; // left as running; requeued on next boot
      const error = e instanceof Error ? e.message : String(e);
      store.finish(job.id, { status: "failed", error });
      log({ event: "job.failed", id: job.id, error, ms: Date.now() - started });
    }
    emit(job.id);
  }

  async function loop() {
    busy = true;
    try {
      for (let job = store.claimNext(); job; job = stopping ? undefined : store.claimNext()) await runOne(job);
    } finally {
      busy = false;
    }
  }

  return {
    events,
    kick() {
      if (!busy && !stopping) idle = loop();
    },
    /** Graceful shutdown: take no new jobs, give the running one `graceMs`, then abort it so the next boot requeues it. */
    async stop(graceMs: number) {
      stopping = true;
      const timer = setTimeout(() => current?.abort(), graceMs);
      await idle;
      clearTimeout(timer);
    },
  };
}

export type Runner = ReturnType<typeof createRunner>;
