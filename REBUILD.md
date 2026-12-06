# FramePilot (Cutroom) — complete rebuild blueprint

Everything needed to rebuild this product from scratch: product behaviour, frontend
routes/state, backend API, planner, FilmCraft adapter, data model, environment,
deploy, and tests. Visual design (colours, type, layout polish) is intentionally out
of scope — this document is behaviour and contracts. Where current code has a known
ceiling, it is marked **ceiling:** with the upgrade path.

Last verified against the code: 6 Dec 2026. Repo: https://github.com/raj921/filmcraft-challenge

---

## 1. Product

**FramePilot** (code name in repo: Cutroom) is a Higgsfield-style AI video studio with
one added feature: **edit any video by describing the change in plain English**.

- **Create:** pick a camera-motion preset, optional start-frame image, prompt, model,
  duration → generate a clip (currently *simulated*, labelled in the UI).
- **Edit (the added feature):** upload a clip ≤ 60 s (or use the sample ad), type one
  sentence, get a **plan checklist** (steps with timecodes + cost) from an open LLM,
  untick steps to skip them, press Run, watch streamed progress, compare before/after,
  Keep as a new version.
- **Library:** every generated / uploaded / edited clip in one grid with filters.

Hard rules the product keeps:

- One primary action per screen state (Generate · Plan edit · Run · Keep).
- No plan step ever runs without the user seeing and approving the checklist.
- Steps the current editor build cannot run are dropped server-side and shown to the
  user as “Not available in this editor build: …” — never silently promised.
- Simulated generation is labelled simulated. No fake downloads, no fake metrics.

## 2. System at a glance

```
Browser (Next.js on Vercel)
  │  PUT  /uploads            (raw video bytes, straight to worker — Vercel caps bodies at 4.5 MB)
  │  POST /plan               {request, seconds}        → {steps[], planner, model, skipped[], cached}
  │  POST /jobs               {media, seconds, steps[]} + Idempotency-Key → 202 {id,status,…}
  │  GET  /jobs/:id/events    SSE progress → done|failed
  │  GET  /files/<name>       media + rendered outputs (HTTP Range)
  ▼
Worker (one container): Hono → token-bucket rate limit → SQLite store → 1-at-a-time queue
  → Editor seam → filmcraft-cli mcp (stdio) → command_run per step → MP4 on disk
Planner chain: DeepSeek (deepseek-chat) → OpenRouter free-model list → deterministic rules
```

Stack: Next.js 16.5 (App Router, webpack) + React 19 + React Spectrum S2 1.9 ·
Node ≥ 24 (TypeScript executed directly, no build step in the worker) ·
Hono 4 + `@hono/node-server` · `node:sqlite` (WAL) · `@modelcontextprotocol/client` 2.4 ·
fast-check (worker dev only). No database server, no Redis, no queue service.

## 3. Repository layout (actual)

```
REBUILD.md                  this file
README.md                   deadline, submission checklist, run commands
docs/system-design.md       backend design v2 (source of system-design.md claims)
docs/frontend-plan.md       SUPERSEDED original plan (stack changed to Spectrum S2)
docs/product-spec.md        product brief as built
docs/agents/*.md            agent-skill conventions (issue tracker etc.)
design/juice-create.html    original design reference (not served)
web/                        Next.js app (Vercel root = ./web)
  next.config.ts            webpack + shared Spectrum macro plugin instance
  postcss.config.mjs        empty config — stops a stray home-folder PostCSS leaking in
  public/media/j0.jpg…j9.jpg  Juice stills (seed posters, preset previews)
  public/sample/ad.mp4|jpg  20 s sample ad (local montage of stills, see §10)
  public/stock/*            Coverr stock loops (hero + feature tabs, free licence)
  src/app/                  routes (§4)
  src/components/           UI components (§4)
  src/lib/                  clips, library, presets, models, planner, worker client
worker/
  src/server.ts             HTTP API, rate limit, CORS, SSE, main() boot/shutdown
  src/plan.ts               tools, validatePlan, rulesPlan, modelPlan (DeepSeek/OpenRouter)
  src/editor.ts             compile() plan→commands; filmcraftEditor (MCP); fakeEditor
  src/runner.ts             1-at-a-time queue consumer, memoization, progress emit
  src/store.ts              SQLite schema + all queries (idempotency lives here)
  src/files.ts              upload streaming+hashing, disk dirs, 24 h sweep
  src/retry.ts              backoff with full jitter (AWS pattern)
  test/plan.test.ts  test/api.test.ts   node:test suites (15 tests)
.env                        DEEPSEEK_API_KEY, JUICE_API_KEY (names only; values never committed)
```

## 4. Frontend (behaviour, not visuals)

Routes (`web/src/app/`):

| Route | Behaviour |
|---|---|
| `/` | FramePilot landing: nav, hero (stock video + example plan card), workflow strip, interactive feature tabs (Generate/Camera/Director/Timeline previews switch video), camera preset showcase (click card → preview still + caption), model cards (demo pricing), Director example, final CTA, footer with GitHub + Coverr credit. CTAs go to real flows: `/create`, `/edit/sample-ad`, `/app`. |
| `/app` | Dashboard: demo project cards (3 seeds), **Create project** (adds card locally, opens `/create`), **Rename** (inline input, saves on blur/Enter), Open links. Empty state exists. Local state only — labelled demo. |
| `/create` | Left panel = Generate form; right = generated clips grid. |
| `/edit` | Drop zone (“Edit a video by describing it”): drag/drop or Browse, ≤ 60 s, types mp4/mov/webm; **Try the sample ad** primary secondary action. Too-long error renders as InlineAlert (never `alert()` — lint `no-alert: error`). On select: probe duration+poster in-browser, upload to worker immediately (so reloads work), save clip to library, navigate to `/edit/<id>`. |
| `/edit/[id]` | `EditWorkspace` (state machine below). Unknown id → IllustratedMessage “This clip isn’t in your library” + Choose a video. |
| `/library` | SegmentedControl filter All/Generated/Edited/Uploaded over the same grid. |

App shell: `layout.tsx` renders Spectrum `<Provider elementType="html">` (locale en-US,
router wired to Next `router.push`, dark scheme default, saved scheme in localStorage
`cutroom.scheme` applied post-hydration). `Navbar` (hidden on `/`): wordmark FramePilot ·
Create · Edit · Library · theme toggle; active segment follows pathname.
Fonts via `next/font/google`: Inter (`--font-sans`), Instrument Serif (`--font-serif`),
JetBrains Mono (`--font-mono`) — consumed by landing CSS only; app screens use Spectrum tokens.

### 4.1 GeneratePanel (`/create`)

- `PresetPicker`: 8 ToggleButtons in a 2-col grid, exactly one selected; section head
  shows the selected preset’s hint. Presets (§7.2).
- `StartFrame`: DropZone for png/jpeg/webp; kept as object URL in browser until upload.
- Prompt TextArea (client-only wrapper, §4.5), Model `Picker` from `lib/models.ts`,
  Duration SegmentedControl 5 s / 10 s. Primary button shows live cost
  `Generate · $x.xx` = `perSecond × seconds`, disabled on empty prompt.
- **Simulated render (ceiling):** creates a library clip with `progress: 0`, ticks
  +12 % every 600 ms to completion; poster = start frame or cycles
  `/media/j0|j2|j4|j6.jpg` by `Date.now() % 4`. No `src` video — clips are poster-only.
  Upgrade: a `/api/generate` route calling fal when `FAL_KEY` exists; card shapes stay.
- Result cards disable while `progress` is set and show a ProgressBar + `Rendering · n%`.

### 4.2 EditWorkspace (`/edit/[id]`, the core flow)

State machine `phase: idle → planning → ready → running → done (+error string)`:

1. `request` prefilled “Cut the dead air, make it 15 seconds, add captions”.
2. **Plan edit** → `POST /plan` (worker). Steps empty → error back to idle.
   On success: keep-all-selected, fresh `idemKey = crypto.randomUUID()`, phase `ready`.
   `skipped[]` from the server renders as “Not available in this editor build: …”.
   Editing the textarea in `ready` drops back to `idle`. Header meta shows
   `Planned by <model>` (rules → “rules (no model available)”).
3. **Checklist** (`PlanList`): multi-select list; unticked = skipped. Each row:
   tool icon, label, `start–end · $x.xx|free · FilmCraft|open video model`.
   Changing selection regenerates the idempotency key. Planning shows Skeleton rows
   (no spinners anywhere). Locked during running/done.
4. **Run · $total|free** → `ensureMedia()`: if clip has no worker `media` id, fetch its
   `src` blob and `PUT /uploads` once, persist returned id + worker URL into the library
   (content-addressed, repeats are free). Then `POST /jobs` with the fresh idempotency key.
   Progress via SSE `watchJob`: ProgressBar label = server stage string.
   `done` → output video + learned duration; `failed` → error, back to `ready`.
5. **CompareStage:** Before (clip `src` or poster img) and After (output video or dimmed
   poster + StatusLight “Rendered by FilmCraft” / “Not run yet”).
6. **Keep as new version:** adds library clip `<id>-<uuid8>`, title `… (edit)`,
   `source: "edited"`, `parentId`, output src; navigates to `/library`. **Undo** returns
   to `ready` with a fresh idempotency key.

**Ceiling:** an in-flight job does not survive a page refresh (job id/plan are component
state, not persisted). SSE auto-reconnect covers transient drops while the page stays open.

### 4.3 Library store (`web/src/lib/library.ts`)

- `useSyncExternalStore` over a module cache + listener set; persisted to localStorage
  key `cutroom.library.v2`. Server snapshot = `SEED_CLIPS`; client snapshot = parsed
  localStorage or seeds on any parse error.
- API: `library.add` (prepend, dedupe by id), `update(id, patch)`, `remove(Set<id>)`,
  `get(id)`, hook `useLibrary()`.
- **Ceiling:** single browser, no sync/accounts. Upgrade: database when accounts exist.
- `Clip` type: `{id, title, poster, seconds, preset, source: generated|uploaded|edited,
  src?, media?, parentId?, progress?}`. `timecode(s)` rounds the *whole* duration
  first (so 59.6 → `1:00`, never `0:60`).

Seed clips (`lib/clips.ts`): `c1…c7` poster-only generated stills
(j1 FPV drone 8 s, j2 Dolly in 5 s, j3 Whip pan 10 s, j4 Handheld 9 s, j5 Crane up 7 s,
j6 Orbit 6 s, j7 Snorricam 10 s) + `sample-ad` (real video, §10, 20 s, Handheld, uploaded).

### 4.4 ClipGrid (shared by /create, /library)

Spectrum CardView grid, multi-select. Card click → `/edit/<id>`. ActionBar on selection:
Edit (first selected), Download (`window.open(src ?? poster)`), Delete (library.remove).
Empty state IllustratedMessage with “Try the sample ad”. Rendering cards disabled with
ProgressBar. **Ceiling:** seeded/generated clips have no `src`; Edit on them works until
Run, which fails honestly with “This clip has no video to edit yet.” Only the sample ad
and user uploads are editable end to end.

### 4.5 ClientTextArea (hydration workaround — keep this pattern)

Spectrum S2’s `TextArea` adds a Chrome-only class via `isChrome()` **during render**
(server: false, Chrome: true), so SSR HTML and first client render always differ →
React hydration mismatch on every page using it. Both usages (GeneratePanel,
EditWorkspace) go through `components/ClientTextArea.tsx`:
`dynamic(() => import("@react-spectrum/s2/TextArea"), { ssr: false })` with the same props.
**Ceiling:** textarea pops in after mount. Upgrade: drop the wrapper when S2 guards
`isChrome()` behind `useIsSSR`.

### 4.6 Frontend data modules

- `lib/presets.ts` — single source for camera moves (§7.2): id, label, hint, and
  `suffix` (what a video model would receive).
- `lib/models.ts` — generate models + $/s: Wan 2.6 `fal-ai/wan/v2.6/image-to-video` 0.08,
  LTX-2 `fal-ai/ltx-2/image-to-video` 0.06, Kling 3.0 `fal-ai/kling-video/v3/image-to-video`
  0.14; `usd(n)` formatter. **Ceiling:** prices estimated from fal pages (Dec 2026);
  read from fal API when billing is wired.
- `lib/planner.ts` — `Step` type (hand-copied from worker `plan.ts`; **ceiling:** two
  copies to keep in sync — extract a shared package when a third consumer appears) and
  `totalCost(steps)`.
- `lib/worker.ts` — the only file that talks to the worker: `WORKER` base
  (`NEXT_PUBLIC_WORKER_URL` ?? `http://localhost:8787`), `uploadVideo` (PUT blob),
  `planEdit`, `startJob` (Idempotency-Key header), `watchJob` (EventSource over
  `progress|done|failed`, returns unsubscribe), `plannerLabel` (strips provider prefix
  and `:free`; rules → “rules (no model available)”). Non-2xx → thrown Error with the
  server’s `{error}` message; network failure → “The editor is offline…”.

## 5. Backend worker

One Node process. Boot (`server.ts` main): ensure `<DATA_DIR>/media|out`, open SQLite,
pick editor (`EDITOR_IMPL=fake` → fake; else `filmcraftEditor(FILMCRAFT_BIN ?? "filmcraft-cli")`),
`store.requeueRunning()` (crash recovery), create runner, `serve` on `PORT` (default 8787),
hourly 24 h sweep, SIGTERM/SIGINT → stop accepting, runner grace 30 s, close store.

### 5.1 HTTP API (all JSON unless noted)

| Endpoint | Contract |
|---|---|
| `GET /health` | `{ok, editor, ready, queue, planner}` — planner is `deepseek` \| `model` \| `rules` by which keys are set. |
| `PUT /uploads` | Raw body, `Content-Type` must map to mp4/mov/webm else **415**. `Content-Length` > limit → **413** (also enforced while streaming). Streams to disk hashing sha256; id = `<sha256hex>.<ext>`; returns **201** `{id, bytes, url:/files/media/<id>}`. Same bytes → same id (stored once). |
| `POST /plan` | `{request, seconds}`; request 1–500 chars, seconds 0 < s ≤ 60 else **400**. Returns `{steps, planner, model, skipped[], cached}`. Response steps are filtered to what this editor build can run (§6.5); filtered labels land in `skipped`. Only model plans with ≥1 runnable step are cached. |
| `POST /jobs` | Header `Idempotency-Key` required, length 8–128 else **400**. Body `{media, seconds, steps}`. Media must match `^[a-f0-9]{64}\.(mp4\|mov\|webm)$` and exist on disk else **404**. Server probes real duration (§7.5); > 60.5 s → **422**. Client steps are re-validated + capability-filtered server-side; empty → **422** “Pick at least one edit this editor can run…”. Queue full (≥ 20 queued+running) → **503** + `Retry-After: 30`. New key → **202** + `Location: /jobs/<id>`; same key + same body → **200** same job; same key + different body → **422**. |
| `GET /jobs/:id` | `{id, status, progress, stage, output:/files/out/<file>\|null, error}` or **404**. |
| `GET /jobs/:id/events` | SSE. Events `progress` (updates), terminal `done`/`failed`, data = same JobView JSON. 15 s `: keep-alive` comments. Subscribes *before* first read so no update is missed; writes serialised in order; stream closes after terminal event. |
| `GET /files/*` | Static from DATA_DIR with `Cache-Control: public, max-age=31536000, immutable` (content-addressed names never change). Range requests supported by the static server (206). |

Rate limiting: per-IP token buckets (middleware): `/uploads` + `/plan` burst 10 refill
10/60 s⁻¹; `/jobs` burst 20 refill 20/60 s⁻¹. Insufficient tokens → **429** +
`Retry-After` seconds. Client IP = **last** `X-Forwarded-For` entry (earlier entries are
client-supplied and spoofable), else socket address. Buckets pruned at 10 000 entries
(oldest first). **Ceiling:** in-memory, single instance; move to DB with a second instance.
CORS: `origin` = `WEB_ORIGIN` list if set else `*`; methods GET/POST/PUT; headers
`Content-Type`, `Idempotency-Key`; exposes `Location`. **Ceiling:** no auth/shared secret —
a public worker is abusable within rate limits; add a secret + `WEB_ORIGIN` before real launch.
Every request logs one JSON line `{t, method, path, status, ms}`; errors → 500 `{error}` generic.

### 5.2 Files (`files.ts`)

- `saveUpload(stream, ext, dataDir, maxBytes)`: pipeline Readable.fromWeb → metering
  Transform (counts bytes, sha256, `TooLarge` past limit) → temp `.<uuid>.part`, then
  atomic `rename` to `<sha256>.<ext>` (same content overwrites same name).
- `sweep(dataDir, 24h)`: deletes files in `media/` + `out/` older than maxAge (mtime).
  Memoized jobs whose output was swept simply re-render (runner checks existence).

### 5.3 Store (`store.ts`, node:sqlite, WAL, busy_timeout 5000)

```sql
jobs(id TEXT PK, idem_key TEXT UNIQUE NOT NULL, hash TEXT NOT NULL, media TEXT NOT NULL,
     steps TEXT NOT NULL /*JSON*/, status TEXT NOT NULL, progress INT DEFAULT 0,
     stage TEXT DEFAULT '', output TEXT, error TEXT, created_at INT NOT NULL)
INDEX jobs_queue(status, created_at)
plans(key TEXT PK, body TEXT NOT NULL, created_at INT NOT NULL)
outputs(hash TEXT PK, file TEXT NOT NULL)
```

Semantics that must survive a rebuild:

- **Idempotency is the UNIQUE constraint**: `INSERT … ON CONFLICT(idem_key) DO NOTHING`
  then `SELECT` by key; `changes === 1` tells the caller it created the job. No races.
- Job `hash` = sha256 of `[media, [[tool,start,end,value|null], …]]` (validated steps only).
- **Memoization:** `outputs[hash]` → output filename `<hash[0..32]>.mp4`; identical
  (media, steps) finishes instantly with the stored file if it still exists on disk.
- `claimNext()`: single atomic `UPDATE … WHERE id = (oldest queued) RETURNING *` →
  status `running`, stage `Starting`.
- Boot: `requeueRunning()` flips `running → queued`, progress 0 (crash recovery).
- `depth()` counts queued+running (drives the 503).

### 5.4 Runner (`runner.ts`)

- One render at a time (FilmCraft export uses all cores): `loop()` claims jobs until
  stopping; `kick()` starts the loop iff idle. Listeners on an internal EventEmitter
  (`"job"` → JobView) feed SSE.
- Progress callback clamps to 0–99, dedupes identical `percent|stage`, writes store,
  emits. Finish writes 100 (done) / 0 (failed). Graceful `stop(ms)`: abort signal after
  grace; aborted running job stays `running` in DB and is requeued next boot.

## 6. Planner (`worker/src/plan.ts`)

### 6.1 Tools (the whole allow-list)

`reframe, remove_pauses, remove_fillers, speed, ai_edit_segment, caption, trim`
— each compiles to allow-listed FilmCraft commands (§7) and nothing else is reachable.

`Step = {id, tool, label, start, end, cost, value?}` — ids are `<tool>-<index>` assigned
during validation. Constants: `MAX_STEPS = 8`, `MAX_AI_SECONDS = 10`,
`AI_PER_SECOND = 0.10`, speed clamp 25–400 (percent).

### 6.2 `validatePlan(raw, seconds, {ai})` — the trust boundary (pure, property-tested)

For any input produce only steps satisfying all of:

- tool in allow-list; `ai_edit_segment` only when `ai` enabled (currently **always off**,
  `AI_SEGMENTS = false` in server.ts — the fal adapter does not exist yet);
- one step per tool, except `ai_edit_segment` may repeat;
- `start`/`end` coerced: non-finite → 0 / seconds, clamped to `[0, seconds]`, then
  **rounded to 2 dp before checking** (a range that rounds to nothing is rejected);
  require `start < end`; AI segment length ≤ 10 s;
- a full-clip `trim` (0…seconds) is dropped (it is no edit);
- `speed` requires finite numeric `value`, clamped/rounded into 25–400;
- label: trimmed input ≤ 80 chars, else per-tool default (“Cut dead air”, …);
- **cost is computed here, never taken from input**: AI steps `(end-start)×0.10` rounded
  2 dp, everything else 0. At most 8 steps. Validation is idempotent.

### 6.3 Rules planner (`rulesPlan`, deterministic fallback, passes through validatePlan)

Keyword → step (all matched on lowercased request; target seconds from
`/(\d+(?:\.\d+)?)\s*(s\b|sec|second)/`):

| Pattern | Step |
|---|---|
| `9:16\|vertical\|reel\|tiktok\|short` | reframe |
| `dead air\|pause\|silence\|tighten` | remove_pauses |
| `\bum+\b\|\buh+\b\|filler` | remove_fillers |
| `(\d+(?:\.\d+)?)\s*x\b` | speed, value = n×100, label `Play at n x` |
| `hook\|opening\|first (3\|three) s` | ai_edit_segment 0–3 “Rework the opening hook” (dropped while AI off) |
| `caption\|subtitle` | caption |
| target seconds t, 0 < t < clip | trim 0–t, label `Keep the first t s` |

### 6.4 Model planner (`modelPlan`) + chain

One OpenAI-compatible chat-completions call, `temperature: 0`, forced tool
`tool_choice: {submit_plan}`; system prompt lists tools/times (“Never invent steps the
user did not ask for”); user message = clip length + request (≤ 500 chars). The reply’s
single `submit_plan` call is JSON-parsed and put through `validatePlan`; empty → throw.
Retries: `retry()` — 3 tries, exponential backoff base 500 ms cap 8 s with full jitter,
honours `Retry-After`, only on 429/5xx/timeout/type errors; request timeout 25 s.

Chain in `POST /plan` (cache key = sha256 of `[lower(request), seconds, FREE_MODELS,
AI_SEGMENTS, providerTag]`; cache hit still re-filters by editor capability):

1. **DeepSeek direct** if `DEEPSEEK_API_KEY`: `POST https://api.deepseek.com/chat/completions`,
   `model: "deepseek-chat"`. (Live-verified; API answers with model `deepseek-flash`.)
2. **OpenRouter** if `OPENROUTER_API_KEY` and circuit breaker closed:
   `models: [nvidia/nemotron-3-ultra-550b-a55b:free, google/gemma-4-31b-it:free,
   google/gemma-4-26b-a4b-it:free]` — OpenRouter falls through the list itself.
   Any failure opens the breaker for 60 s (rules answer meanwhile).
3. **Rules** — UI shows “Planned by rules (no model available)”, never pretends.

DeepSeek vs OpenRouter: DeepSeek direct is the better primary (native tool calling,
cheap, deterministic); OpenRouter’s value is multi-model free fallbacks. Hence the chain.

### 6.5 Editor capability gate (`editor.canRun(step)`)

`compile([step])` is checked against the real CLI: command ids must exist in
`filmcraft-cli commands --json`, **and** any `transcript.*` command additionally requires
`transcript.models` → `{available: true}`. The v0.21.0 release CLI is built **without
Whisper**: `transcript.generate` exists in the catalog but `available: false`, so
`remove_pauses`, `remove_fillers`, and `caption` steps are dropped at plan/job time with
labels surfaced in `skipped`. Verified runnable in this build: **trim, speed, reframe**.
Upgrade: ship a Whisper-enabled CLI build (or feed transcripts via `transcript.set`) and
the gate passes those steps with no code change.

## 7. FilmCraft adapter (`worker/src/editor.ts`)

### 7.1 Install (release binary, no Rust build)

FilmCraft = `storytold/filmcraft`, open-source Rust NLE; `filmcraft-cli` is its
headless control surface (650+ engine commands over MCP/CLI). Pin **v0.21.0**:

- macOS: `filmcraft-cli-0.21.0-macos-universal.zip` from GitHub releases; verify its
  sha256 against the release `SHA256SUMS.txt`; unzip → `filmcraft-cli` (~194 MB).
  Installed here at `~/.local/opt/filmcraft-cli-0.21.0-macos-universal/filmcraft-cli`.
- Linux (deploy): `filmcraft-0.21.0-linux-x86_64.tar.gz` (or aarch64) from the same release.
- **Gotcha (v0.21.0):** plain `filmcraft-cli mcp` *is* the headless session;
  `--headless` is rejected (`unknown mcp option`). `--bridge` is deprecated — don’t use it.

### 7.2 Presets (frontend single source, `lib/presets.ts`)

| id | label | hint | suffix sent to a video model |
|---|---|---|---|
| dolly-in | Dolly in | Slow push toward the subject | slow dolly-in camera move |
| crane-up | Crane up | Rise and reveal the scene | crane up reveal shot |
| orbit | Orbit | Circle around the subject | 360 orbit around the subject |
| whip-pan | Whip pan | Fast blur to the side | whip pan with motion blur |
| handheld | Handheld | Natural, slightly shaky | handheld documentary camera |
| bullet-time | Bullet time | Frozen moment, camera moves | bullet time frozen moment |
| fpv | FPV drone | Fast fly-through | FPV drone fly-through |
| snorricam | Snorricam | Camera locked to the subject | snorricam body-mounted shot |

### 7.3 `compile(steps, input, output)` — pure, property-tested

Fixed order regardless of model order: import → framing → cuts/transcript → captions →
speed → export. `$item` placeholder is replaced by the id `file.import` returns
(parsed defensively from its result: `items[0].id ?? item ?? id`).

| Steps present | Commands |
|---|---|
| always | `file.import {paths:[input]}` (w1) |
| reframe | `file.newSequence {name:"Edit 9:16", width:1080, height:1920}` (1), `timeline.place {item}` (1), `edit.selectAll` (0), `clip.scaleToFrameSize` (1) |
| else | `file.newSequence {name:"Edit", fromItems:[item]}` (1) |
| pauses/fillers/caption any | `transcript.generate {items:[item], model:"whisper-base", language:"auto"}` (6) |
| remove_pauses | `transcript.removePauses {minSeconds:0.6, keepSeconds:0.15}` (1) |
| remove_fillers | `transcript.removeFillers {}` (1) |
| caption | `transcript.createCaptions {maxChars:32, lines:1}` (1) |
| speed | `edit.selectAll` (0), `clip.speedDuration {speed:value, ripple:true}` (1) |
| always last | `file.exportMedia {path:output, format:"h264", burnCaptions:bool(caption), wait:true, range:"entire" \| {range:"custom", startSeconds, endSeconds} (trim)}` (10) |

Progress: weights → percent spans; per-command base = done/total×100; MCP progress
notifications map into the span. Per-tool timeout 120 s, reset on progress.
`FakeEditor` (tests/`EDITOR_IMPL=fake`): walks the same compiled stages with delays,
then copies input→output. `probeSeconds(path)`: FilmCraft `probe` → `duration` ticks ÷
254 016 000 000 ticks/s (fake editor returns `undefined` → client seconds are trusted,
tests only).

## 8. Job lifecycle (end to end)

1. Client uploads (or reuses content-addressed media) → media id.
2. `POST /plan` → validated, capability-filtered steps (+ `skipped` labels) → UI checklist.
3. `POST /jobs` with `Idempotency-Key` → server re-validates, probes true duration,
   hashes (media, steps), inserts-or-returns job row, kicks runner → 202.
4. Runner claims oldest queued job → memo hit? finish instantly : spawn MCP session,
   run compiled commands, stream % + stage → SSE → export file → `outputs` memo + finish.
5. Browser swaps After video to `/files/out/<hash32>.mp4`; Keep saves it to the library
   as a new edited clip. Pressing Run twice / refreshing safety: idempotency key +
   phase guard client-side, DB constraint server-side; refresh mid-run loses the *view*
   (§4.2 ceiling) but never double-renders.

## 9. Environment variables

| Var | Where | Meaning |
|---|---|---|
| `DEEPSEEK_API_KEY` | worker | enables DeepSeek planner (primary). In root `.env`; worker `dev` script loads `../.env`, `start` does not — pass `--env-file-if-exists=../.env` or export it. |
| `OPENROUTER_API_KEY` | worker | enables OpenRouter fallback chain. |
| `FILMCRAFT_BIN` | worker | path to `filmcraft-cli` (default `filmcraft-cli` on PATH). |
| `EDITOR_IMPL=fake` | worker | stub editor (tests/local without binary). |
| `DATA_DIR` | worker | media/out/db root (default `./data`). |
| `PORT` | worker | default 8787. |
| `WEB_ORIGIN` | worker | comma-list CORS origins (default `*`). |
| `NEXT_PUBLIC_WORKER_URL` | web | worker base URL in production (default `http://localhost:8787` — **must be set on Vercel**). |
| `FAL_KEY` | — | planned for real generation + `ai_edit_segment`; **not read by current code**. |
| `JUICE_API_KEY` | root `.env` | present locally; **not referenced by current app code**. |

Rules: keys live only in `.env` files (gitignored), never committed or echoed.
One paid DeepSeek/OpenRouter *sample* call to verify wiring is the expected test size.

## 10. Assets

- **Sample ad** (`web/public/sample/ad.mp4`, 20 s, 1280×720, ~180 KB): ffmpeg concat of
  4 library stills (j1, j2, j4, j6) × 5 s, silent AAC track, faststart; poster = frame at
  1 s scaled 640×360. (The original remote sample URLs return HTTP 403 — keep it local.)
- **Seed posters:** `web/public/media/j0.jpg…j9.jpg` (Juice design stills).
- **Landing stock:** Coverr free-licence loops in `web/public/stock/` (beach hero,
  gimbal, city; 640×360 previews + extracted poster frames). Watermarked sources
  (Mixkit/Envato previews) were rejected.
- Attribution in UI footer: “Stock footage via Coverr (free licence)”.

## 11. Run, test, deploy

```bash
# Worker + web (dev web on 3100; worker loads root .env for DeepSeek)
FILMCRAFT_BIN="$HOME/.local/opt/filmcraft-cli-0.21.0-macos-universal/filmcraft-cli" \
  node --env-file-if-exists=../.env src/server.ts        # in worker/  (real editor)
EDITOR_IMPL=fake npm --prefix worker start               # stub editor alternative
npm --prefix web run dev -- -p 3100                      # web (webpack is mandatory: macro plugin)

# Checks
npm --prefix worker test          # 15 tests (node:test + fast-check properties)
npm --prefix worker run typecheck
npm --prefix web test             # timecode unit test
npm --prefix web run lint         # includes no-alert: error
npx --prefix web tsc --noEmit
npm --prefix web run build        # production build (--webpack)
```

Dev-server gotcha: pages 500ing with `Can't resolve 'macro-….css'` = stale `web/.next`
Spectrum macro cache → stop server, delete `web/.next`, restart. (Documented in README.)

**Deploy (planned, not yet done):** web → Vercel (root `web/`, env
`NEXT_PUBLIC_WORKER_URL` = worker URL). Worker → one Linux container with the 0.21.0
Linux tarball on PATH, `DATA_DIR` on persistent disk, `--max-instances=1 --cpu=2
--memory=4Gi` (SQLite + disk are single-instance by design), envs from §9 incl.
`WEB_ORIGIN` = Vercel origin. Rollback = previous revision/traffic shift. Zero-signup
fallback: `cloudflared tunnel --url http://localhost:8787` from a laptop.
**Ceiling:** disk + SQLite mean one instance; move storage to R2 (S3 API behind
`files.ts` seam) + Postgres before a second instance.

Submission (challenge): live app link + Paxel report + DM/email to
nikunj@convictionlabs.ai. Deadline 7 Dec 2026 23:59 UTC, code freeze 20:00 UTC.

## 12. Test inventory (what “working” means)

Worker (`node --test`, fast-check properties over `validatePlan`/`compile`/`rulesPlan`):
plan invariants for any input · validation idempotent · rules always valid ·
compile allow-list + always ends with exactly one export + transcript generated ≤ once ·
model planner drops unknown tools/full-clip trims · DeepSeek endpoint shape ·
retry backoff/4xx behaviour · content-addressed uploads + type check + Range 206 ·
idempotency (same key same job, clash 422) · command smuggling refused · SSE order +
memoization · rules fallback without keys · capability filtering (+`skipped` labels) ·
rate limit 429 + spoofed-XFF still limited · probed duration > 60 s refused (422).

Web: timecode rounding. Lint: Next core-web-vitals + TypeScript + `no-alert: error`.

Browser acceptance (drive it, don’t trust status codes):

1. `/` loads clean (no console errors), tabs switch previews, preset cards select.
2. `/app` create-project adds a card and opens the studio; rename persists in-session.
3. `/edit` → Try the sample ad → Plan edit (checklist + skipped note) → untick a step →
   Run → progress → After video plays → Keep → clip appears in `/library` as edited.
4. Upload a real ≤ 60 s file → workspace survives reload (worker URL, not `blob:`) → Run works.
5. `/create` → Generate shows simulated progress honestly; model/duration change the price.

## 13. Known ceilings (deliberate, with upgrade paths)

| Ceiling | Where | Upgrade |
|---|---|---|
| Generation simulated (poster-only clips) | GeneratePanel | fal route when `FAL_KEY` exists |
| Captions/dead-air/fillers unavailable | release CLI lacks Whisper | Whisper-enabled build or `transcript.set`; gate auto-passes |
| `ai_edit_segment` compiled but never offered (`AI_SEGMENTS=false`) | server.ts | fal adapter (Wan 2.7 edit / LTX Retake), flip flag |
| Library in localStorage, single browser | library.ts | DB + accounts |
| Uploads/outputs on local disk, 24 h sweep | files.ts | R2 via the same two functions |
| In-memory rate buckets, CORS `*`, no auth secret | server.ts | DB buckets + `WEB_ORIGIN` + shared secret at deploy |
| Job view lost on refresh mid-render | EditWorkspace | persist {plan, jobId} per clip, re-attach SSE on mount |
| TextArea client-only (pop-in) | ClientTextArea.tsx | drop when S2 fixes `isChrome()` SSR |
| Step type hand-copied web↔worker | planner.ts | shared package at third consumer |
| Domain prices estimated | models.ts | read fal API when billing wired |
| `/app` dashboard is local demo state | app/page.tsx | persist projects with accounts |

## 14. Rebuild order (from scratch)

1. Worker first: `files.ts` (content-addressed upload) → `store.ts` (schema +
   idempotency) → `plan.ts` (validate/rules/model chain) → `editor.ts` (compile +
   MCP + capability gate + probe) → `runner.ts` → `server.ts` endpoints. Tests at each seam.
2. Install pinned `filmcraft-cli` 0.21.0; verify `commands --json`, `transcript.models`,
   one manual trim export end to end.
3. Web shell: Next + Spectrum webpack macro config, Provider/Navbar, library store + seeds.
4. Edit flow (tracer bullet): sample ad → plan → checklist → run → SSE progress → compare → keep.
5. Create (simulated, labelled) + Library grid + filters.
6. Landing + dashboard, stock assets, FramePilot fonts/tokens.
7. DeepSeek key wiring + one live sample plan call; OpenRouter fallback; rules last.
8. Full checklists in §12, then deploy (§11) and submit.
