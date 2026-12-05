import type { Step } from "./planner";

// The worker (Hono + FilmCraft) is the backend; uploads go straight to it because Vercel functions cap bodies at 4.5 MB.
export const WORKER = process.env.NEXT_PUBLIC_WORKER_URL ?? "http://localhost:8787";
export const workerUrl = (path: string) => (path.startsWith("http") ? path : `${WORKER}${path}`);

export type Plan = { steps: Step[]; planner: "model" | "rules"; model: string; cached: boolean; skipped?: string[] };
export type JobView = { id: string; status: "queued" | "running" | "done" | "failed"; progress: number; stage: string; output: string | null; error: string | null };

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(workerUrl(path), init);
  } catch {
    throw new Error("The editor is offline. Try again in a minute.");
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `The editor answered ${res.status}.`);
  return body as T;
}

export const uploadVideo = (file: Blob) =>
  call<{ id: string; url: string }>("/uploads", { method: "PUT", headers: { "Content-Type": file.type || "video/mp4" }, body: file });

export const planEdit = (request: string, seconds: number) =>
  call<Plan>("/plan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ request, seconds }) });

export const startJob = (body: { media: string; seconds: number; steps: Step[] }, idempotencyKey: string) =>
  call<JobView>("/jobs", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
    body: JSON.stringify(body),
  });

/** Follows a job over SSE (EventSource reconnects by itself); returns a function that stops listening. */
export function watchJob(id: string, onUpdate: (job: JobView) => void): () => void {
  const source = new EventSource(workerUrl(`/jobs/${id}/events`));
  const handle = (e: MessageEvent) => {
    const job = JSON.parse(e.data) as JobView;
    onUpdate(job);
    if (job.status === "done" || job.status === "failed") source.close();
  };
  for (const type of ["progress", "done", "failed"]) source.addEventListener(type, handle);
  return () => source.close();
}

export const plannerLabel = (p: Plan) =>
  p.planner === "rules" ? "rules (no model available)" : p.model.replace(/^[^/]+\//, "").replace(/:free$/, "");
