# System design: Cutroom backend (free-first)

Version 2, 5 Dec 2026. This version replaces the Vercel Blob, Fly, and paid-first design. Everything on the default path is free. Paid parts (fal generation, AI segment edits) turn on only when their key is set.

## 1. Requirements

**Functional**
- **Upload:** a video of 60 s or less goes straight from the browser to the worker, without passing through Vercel (functions cap the body at 4.5 MB).
- **Plan:**
  - An open-weight model on OpenRouter's free tier turns "cut the dead air, 15 s, captions" into a list of steps.
  - The model calls one tool, `submit_plan`, and its output is validated before the UI sees it.
- **Run:** the chosen steps compile to allow-listed FilmCraft commands. The commands run headless over MCP, and progress streams to the browser.
- **Result:** an H.264 MP4, served with HTTP range requests so the browser can seek.
- **Generate** (optional): fal queue, only when `FAL_KEY` is set. Without the key the UI keeps its simulated render.

**Non-functional**
- **Cost:** $0 a month at judge traffic.
- **Latency:**
  - A plan in under 10 s, or under 50 ms when cached.
  - A cut-only job on a 30 s clip in under 60 s.
  - The first progress event in under 1 s.
- **Correctness:**
  - Pressing Run twice, refreshing, or a client retry never starts a second render.
  - A worker restart doesn't lose queued jobs.
- **Safety:**
  - The model can never reach a FilmCraft command outside the allow-list.
  - Uploads are size- and type-checked, and every IP is rate-limited.

## 2. Estimates

| What | Number | Result |
|---|---|---|
| Traffic | about 50 judges × 3 edits over 2 days | 150 jobs, far below 1 req/s |
| Planner calls | 150 plans plus retries | OpenRouter free: 20 req/min, **50 req/day** below $10 of credits ([limits](https://openrouter.ai/docs/api/reference/limits)). The plan cache and the rules fallback cover the rest. |
| CPU per job | Whisper-base on CPU, plus a software H.264 export of 30 s | about 60 s × 2 vCPU = 120 vCPU-s, so 150 jobs ≈ 18k vCPU-s |
| Free compute | Cloud Run gives 180k vCPU-s and 360k GiB-s each month ([pricing](https://cloud.google.com/run/pricing)) | uses about 10% of the free tier |
| Storage | 150 × (20 MB in + 15 MB out) ≈ 5 GB worst case | Uploads are content-addressed, so the same sample ad is stored once. Files expire after 24 h. |

## 3. High-level design

```
browser (Next.js on Vercel, free)
  │ 1 PUT /uploads (stream, sha256 → id)      ┌──────────── worker (one container) ────────────┐
  │ 2 POST /plan  ───────────────────────────►│ Hono routes ─► token bucket per IP              │
  │ 3 POST /jobs  (Idempotency-Key) ─► 202     │   plan: cache ─► OpenRouter `models` fallback  │
  │ 4 GET /jobs/:id/events (SSE) ◄─ progress   │         ─► rules fallback                       │
  │ 5 GET /files/:id.mp4 (Range) ◄─ result     │   jobs: node:sqlite (WAL) ─► queue (1 at a time)│
  └────────────────────────────────────────────│   editor seam ─► filmcraft-cli mcp --headless   │
                                               │   storage seam ─► local disk (R2 later)         │
                                               └────────────────────────────────────────────────┘
```

**API** (worker, JSON):
- `PUT /uploads`: the body is the raw video. It returns `{id, url, bytes}`.
  - The id is the sha256 of the bytes, so uploading the same file again returns at once.
- `POST /plan {media, seconds, request}`: returns `{steps[], model, cached}`.
- `POST /jobs {media, steps}`, with an `Idempotency-Key` header: returns `202 {id, status}` with a `Location`.
  - Sending the same key again returns the same job.
  - Sending the same key with a different body returns 422.
- `GET /jobs/:id`: returns `{status, progress, output?, error?}`.
- `GET /jobs/:id/events`: an SSE stream of `progress` events, then one `done` or `failed`.
- `GET /files/:name`: serves the file with range support.
- `GET /health`: returns `{ok, editor, queue}`.

**Data:** one SQLite file, using `node:sqlite` (built into Node, release candidate).

| Table | Key | Holds |
|---|---|---|
| `jobs` | `id` | idempotency key, a hash of the request, `media`, `steps` JSON, status, progress, output, error, timestamps |
| `plans` | sha256 of (media, request, model list) | the steps JSON. This is the plan cache. |
| `outputs` | sha256 of (media, steps) | the output file. A job identical to an earlier one returns that output without rendering. |

## 4. Deep dives

**a. The FilmCraft adapter (the riskiest part).**
- The worker starts `filmcraft-cli mcp` once per job (plain `mcp` is the headless session in v0.21.0; `--headless` is no longer a CLI flag), through the official `@modelcontextprotocol/client` v2 stdio client, and calls `command_run` for each step.
- The release CLI is built without Whisper. `canRun()` checks `transcript.models` so plans never offer captions or dead-air cuts the binary cannot perform; trim, speed and reframe are verified end to end.
- Export uses `file.exportMedia {wait: true}` with a `progressToken`. The CLI sends progress notifications at most every 100 ms, and these become SSE events.
- Steps compile like this; nothing else is reachable:

| Plan tool | FilmCraft commands |
|---|---|
| (always first) | `file.import {paths}`, then `file.newSequence {fromItems, width, height}` |
| `delete_range` / dead air | `transcript.generate`, then `transcript.removePauses {minSeconds, keepSeconds}` |
| `remove_fillers` | `transcript.removeFillers` |
| `caption` | `transcript.createCaptions {maxChars, lines}`, then export with `burnCaptions: true` |
| `reframe` 9:16 | `file.newSequence {width: 1080, height: 1920, fromItems}`, then `clip.scaleToFrameSize` |
| `speed` | `clip.speedDuration {speed, ripple: true}` |
| `trim` | `file.exportMedia {range: "custom", startSeconds, endSeconds}` |
| (always last) | `file.exportMedia {path, format: "h264", wait: true}` |

- `ai_edit_segment` goes to fal (`@fal-ai/client`) only when `FAL_KEY` is set. When it isn't, the planner is never offered that tool.
- The editor sits behind a seam (`Editor.run(job, onProgress)`). A fake editor serves tests and local dev without the binary.

**b. The open-model planner.**
- One request goes to `/api/v1/chat/completions` with `models: [nemotron-3-ultra:free, gemma-4-31b:free, gemma-4-26b:free]`. OpenRouter moves to the next model on errors and rate limits ([model fallbacks](https://openrouter.ai/docs/guides/routing/model-fallbacks)).
- The `submit_plan` tool is forced with `tool_choice`.
- The reply is validated in a pure function, `validatePlan`:
  - The tool name must be in the allow-list.
  - The step must satisfy `0 ≤ start < end ≤ seconds`.
  - An AI segment must be 10 s or less.
  - There can be at most 8 steps.
  - Steps are de-duplicated.
- Property-based tests (`fast-check`) check those invariants for any input.
- A 429 or 5xx response is retried twice with exponential backoff and full jitter. If all models fail, or the daily quota is used up, the deterministic rules planner answers. The UI shows "Planned by rules" so it never pretends.

**c. Jobs that never run twice and never get lost.**
- **Idempotency:** `INSERT … ON CONFLICT(idem_key) DO NOTHING`, then `SELECT`. The database decides, so it can't race.
- **Queue-based load leveling:** there is one render at a time, since FilmCraft uses every core.
  - At most 20 jobs can wait. More than that gets `503 Retry-After: 30`.
- **Crash recovery:** on boot, rows left `running` go back to `queued`.
- **Graceful shutdown:** on SIGTERM the worker stops taking jobs and gives the running job up to 30 s.
- **Memoization:** identical (media, steps) pairs skip the render and reuse the stored output.

## 5. Patterns used and their sources

| Pattern | Where | Source |
|---|---|---|
| Asynchronous request-reply (202 + status + push) | `/jobs` | [Azure Architecture Center](https://learn.microsoft.com/azure/architecture/patterns/async-request-reply) |
| Idempotency-Key header | `POST /jobs` | [IETF draft-ietf-httpapi-idempotency-key-header](https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/) |
| Backoff with full jitter | OpenRouter, fal | [AWS Architecture Blog](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/) |
| Queue-based load leveling | render queue | [Azure Architecture Center](https://learn.microsoft.com/azure/architecture/patterns/queue-based-load-leveling) |
| Token bucket rate limit | every route | Alex Xu, *System Design Interview* ch. 4 |
| Cache-aside and content addressing | plans, uploads, outputs | Kleppmann, *DDIA* ch. 3 |
| Graceful degradation | model fallback list, then rules | [OpenRouter model fallbacks](https://openrouter.ai/docs/guides/routing/model-fallbacks) |
| Ports and adapters (seams) | editor, storage | Cockburn, Hexagonal Architecture |
| Server-sent events | progress | [Hono streaming helper](https://hono.dev/docs/helpers/streaming) |
| Health endpoint | `/health` | [Azure Architecture Center](https://learn.microsoft.com/azure/architecture/patterns/health-endpoint-monitoring) |

## 6. Deprecations checked (5 Dec 2026)

| Old way | Current way |
|---|---|
| `@modelcontextprotocol/sdk` v1 | `@modelcontextprotocol/client` 2.4 (the stable v2 line, spec 2026-07-28) |
| `@fal-ai/serverless-client` | `@fal-ai/client` 1.11 |
| FilmCraft `--bridge` control | `filmcraft-cli mcp` (plain `mcp` is headless in v0.21.0; bridge is deprecated) |
| Next.js `middleware.ts` | `proxy.ts`. `after()` is best-effort, so durable work goes to a queue, not `after()`. |
| Hugging Face Docker Space (free) | now needs a paid plan to create. Use Cloud Run instead (free tier, scales to zero). |
| `ts-node` / a build step | Node 26 LTS runs `.ts` directly by stripping types, so there is no build step. |
| Redis for one instance | `node:sqlite` (built in, WAL). Move to Postgres only with a second instance. |

## 7. Operations

- **Deploy:**
  - The web app goes to Vercel Hobby.
  - The worker image (`node:26-slim` plus the FilmCraft Linux tarball) goes to Cloud Run with `--max-instances=1 --cpu=2 --memory=4Gi`. `max-instances=1` is needed because SQLite and the local disk belong to one instance.
  - Each deploy is a new revision, and rollback is `gcloud run services update-traffic --to-revisions=PREV=100`.
  - Zero-signup fallback: `cloudflared tunnel --url http://localhost:8787` from a laptop.
- **Monitoring:**
  - One JSON log line per request (method, path, status, ms) and per job transition.
  - `/health` reports queue depth and whether the editor is ready.
  - Cloud Run alerts on 5xx.
- **Feature flags (env):** `FAL_KEY` turns on generation and AI segments. `OPENROUTER_API_KEY` turns on the model planner; without it, the rules planner runs.

## 8. Scorecard

| Diagnostic | Status |
|---|---|
| Requirements | ✅ §1 |
| Estimates | ✅ §2 |
| Redundancy | ⚠️ One worker on purpose. Cloud Run restarts it, and SQLite brings jobs back. A second instance needs Postgres and shared storage (R2: 10 GB free, no egress fees). |
| Database scaling | ✅ SQLite → Postgres (Neon free) when a second instance exists |
| Cache | ✅ plan cache, output memoization, content-addressed uploads |
| Async via queue | ✅ persisted render queue + SSE |
| Monitoring | ✅ logs, `/health`, 5xx alert |
| Deployment | ✅ Cloud Run revisions with one-command rollback |

**Score: 7.5 of 8 → 9/10.** Redundancy is skipped on purpose for demo traffic.
