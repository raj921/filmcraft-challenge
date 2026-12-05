import { DatabaseSync } from "node:sqlite";
import type { Step } from "./plan.ts";

export type Status = "queued" | "running" | "done" | "failed";
export type Job = {
  id: string;
  idemKey: string;
  hash: string;
  media: string;
  steps: Step[];
  status: Status;
  progress: number;
  stage: string;
  output: string | null;
  error: string | null;
  createdAt: number;
};

type Row = Omit<Job, "steps" | "idemKey" | "createdAt"> & { idem_key: string; steps: string; created_at: number };
const toJob = (r: Row): Job => ({
  id: r.id, idemKey: r.idem_key, hash: r.hash, media: r.media, steps: JSON.parse(r.steps), status: r.status,
  progress: r.progress, stage: r.stage, output: r.output, error: r.error, createdAt: r.created_at,
});

/** One SQLite file holds jobs, the plan cache and render memoization; SQLite's constraints settle every race. */
export function openStore(file: string) {
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY, idem_key TEXT NOT NULL UNIQUE, hash TEXT NOT NULL, media TEXT NOT NULL, steps TEXT NOT NULL,
      status TEXT NOT NULL, progress INTEGER NOT NULL DEFAULT 0, stage TEXT NOT NULL DEFAULT '', output TEXT, error TEXT,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS jobs_queue ON jobs (status, created_at);
    CREATE TABLE IF NOT EXISTS plans (key TEXT PRIMARY KEY, body TEXT NOT NULL, created_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS outputs (hash TEXT PRIMARY KEY, file TEXT NOT NULL);
  `);
  const q = {
    insert: db.prepare(
      `INSERT INTO jobs (id, idem_key, hash, media, steps, status, created_at) VALUES (?, ?, ?, ?, ?, 'queued', ?)
       ON CONFLICT (idem_key) DO NOTHING`,
    ),
    byKey: db.prepare(`SELECT * FROM jobs WHERE idem_key = ?`),
    byId: db.prepare(`SELECT * FROM jobs WHERE id = ?`),
    next: db.prepare(
      `UPDATE jobs SET status = 'running', stage = 'Starting' WHERE id =
         (SELECT id FROM jobs WHERE status = 'queued' ORDER BY created_at LIMIT 1) RETURNING *`,
    ),
    depth: db.prepare(`SELECT COUNT(*) AS n FROM jobs WHERE status IN ('queued', 'running')`),
    requeue: db.prepare(`UPDATE jobs SET status = 'queued', progress = 0, stage = '' WHERE status = 'running'`),
    progress: db.prepare(`UPDATE jobs SET progress = ?, stage = ? WHERE id = ?`),
    finish: db.prepare(`UPDATE jobs SET status = ?, progress = ?, stage = '', output = ?, error = ? WHERE id = ?`),
    planGet: db.prepare(`SELECT body FROM plans WHERE key = ?`),
    planSet: db.prepare(`INSERT OR REPLACE INTO plans (key, body, created_at) VALUES (?, ?, ?)`),
    outGet: db.prepare(`SELECT file FROM outputs WHERE hash = ?`),
    outSet: db.prepare(`INSERT OR REPLACE INTO outputs (hash, file) VALUES (?, ?)`),
  };

  return {
    /** Idempotent create: the same key always returns the first job; `created` says whether this call made it. */
    createJob(j: { idemKey: string; hash: string; media: string; steps: Step[] }): { job: Job; created: boolean } {
      const { changes } = q.insert.run(crypto.randomUUID(), j.idemKey, j.hash, j.media, JSON.stringify(j.steps), Date.now());
      return { job: toJob(q.byKey.get(j.idemKey) as Row), created: changes === 1 };
    },
    getJob: (id: string) => {
      const r = q.byId.get(id) as Row | undefined;
      return r && toJob(r);
    },
    claimNext: () => {
      const r = q.next.get() as Row | undefined;
      return r && toJob(r);
    },
    depth: () => Number((q.depth.get() as { n: number }).n),
    requeueRunning: () => Number(q.requeue.run().changes),
    setProgress: (id: string, progress: number, stage: string) => void q.progress.run(progress, stage, id),
    finish: (id: string, r: { status: "done" | "failed"; output?: string; error?: string }) =>
      void q.finish.run(r.status, r.status === "done" ? 100 : 0, r.output ?? null, r.error ?? null, id),
    getPlan: (key: string) => (q.planGet.get(key) as { body: string } | undefined)?.body,
    setPlan: (key: string, body: string) => void q.planSet.run(key, body, Date.now()),
    getOutput: (hash: string) => (q.outGet.get(hash) as { file: string } | undefined)?.file,
    setOutput: (hash: string, file: string) => void q.outSet.run(hash, file),
    close: () => db.close(),
  };
}

export type Store = ReturnType<typeof openStore>;
