export class HttpError extends Error {
  status: number;
  retryAfter?: number;
  constructor(status: number, body: string, retryAfter?: number) {
    super(`HTTP ${status}: ${body.slice(0, 200)}`);
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

const transient = (e: unknown) =>
  e instanceof HttpError ? e.status === 429 || e.status >= 500 : e instanceof Error && (e.name === "TimeoutError" || e.name === "TypeError");

/** Exponential backoff with full jitter (AWS Architecture Blog); honours Retry-After when the server sends one. */
export async function retry<T>(
  fn: (attempt: number) => Promise<T>,
  { tries = 3, base = 500, cap = 8_000, sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms)) } = {},
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn(attempt);
    } catch (e) {
      if (attempt + 1 >= tries || !transient(e)) throw e;
      const jitter = Math.random() * Math.min(cap, base * 2 ** attempt);
      const hinted = e instanceof HttpError && e.retryAfter ? Math.min(cap, e.retryAfter * 1000) : 0;
      await sleep(Math.max(jitter, hinted));
    }
  }
}
