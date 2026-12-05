# Frontend plan: Cutroom

> **Superseded (6 Dec 2026):** the shipped stack is React Spectrum S2, not shadcn/Tailwind, and the lint rules below were never wired up. Backend truth: [system-design.md](system-design.md); UI truth: `web/src/`. Treat the rest as the original plan.

The working name is **Cutroom**; rename it freely. It must not use Higgsfield's name, logo or look.
Stack: Next.js (App Router) + shadcn/ui + Tailwind, deployed on Vercel. Read `node_modules/next/dist/docs/` before writing code, because this Next version has breaking changes.

## Rules every file follows

These come from the two posts and match `~/.claude/CLAUDE.md`. They are enforced by lint and tests (`eslint/design-scale.mjs` and `src/app/tokens.test.ts`, copied over from bangkok-envelope), not by memory.

**UI rules** (from the UI-slop post):

| Rule | What it means here |
|---|---|
| Visual hierarchy | Each screen state has one primary button: **Generate**, **Plan edit**, **Run**, or **Keep**. Everything else uses the `outline` or `ghost` style. |
| Whitespace | Sections use `p-4` and items inside use `gap-2`, so the space between sections is twice the space inside them. |
| 8-pt grid | Spacing uses only `1` (4 px, for tight inner gaps) and `2/4/6/8/12/16`. |
| Type scale | Four sizes on a 1.25 ratio: `caption` 12, `body` 15, `heading` 19, `title` 24. Timecodes use a mono font at `caption` or `body` size. |
| One accent | **Tungsten**: `#FF8A1F` in dark mode, and `#B85400` in light mode because the bright tone fails 3:1 on white. It appears only on the primary button and on `aria-pressed/selected/focus-visible`. Everything else uses grey `fg-*` and `line` tokens. |
| Contrast | Text reaches at least 4.5:1 and borders/marks at least 3:1, in both themes. `tokens.test.ts` computes the ratios. |
| Empty state | Each empty view says what goes there and offers one action: "Try the sample ad". |
| Skeleton | While loading, show grey shapes of the real content (grid cards, plan rows, shot strip). There are no spinners anywhere. |
| Micro-interaction | The only animation is the button press: `scale .98`, 150 ms ease-out. Lint rejects `transition-all`, `animate-spin` and `animate-bounce`. |
| Affordance | Anything you can click has a border or fill and a hover/pressed state. Rows that open have a chevron. |
| Restraint | No shadows, gradients, glows or decorative badges. Video frames supply the colour. |
| Optical alignment | Nudge the play-icon triangle `translate-x-px`, and align icons to the text cap height. |

**Code rules** (from the code-slop post):

| Rule | Where it applies |
|---|---|
| Tracer bullet | Build Edit end to end first, before any polish: sample ad → plan → run → compare. |
| Deep module | `lib/plan.ts` exposes `validatePlan(raw, clip)`; the UI never checks plan rules on its own. `lib/worker.ts` exposes `runPlan()` and `getJob()` only. |
| Seams | Each external service is reached from exactly one file: `lib/fal.ts`, `lib/openrouter.ts`, `lib/worker.ts`. Playwright stubs them with `page.route`. |
| Single source of truth | Colours live in `globals.css`, presets in `lib/presets.ts`, models and prices in `lib/models.ts`, the LLM tool list in `lib/tools.ts` (the worker imports the same JSON), and strings in `i18n/en.ts`. |
| Invariants + property tests | For any random clip and plan, a validated plan has every range inside the clip, every AI segment at 10 s or less, a cost of 0 or more and no NaN (fast-check). |
| Golden test | `plan.golden.test.ts` freezes the plans for 4 sample requests, using a recorded LLM reply. |
| Guard clauses | Return early on the bad case; lint `max-depth: 3`. |
| Blast radius | Each component file stays under 150 lines (lint enforces it). Split a file rather than let it grow. |
| Idempotency | `Run` sends `idemKey = hash(clipId + plan)`, so pressing it twice or refreshing never starts a second job. |
| Backoff with jitter | Job polling waits 2 s, then up to 8 s with jitter. This is the only retry loop. |
| Feature flag | `NEXT_PUBLIC_HOOKS=1` turns on the Hook variants stretch feature, which is off by default. |

## Hierarchy

```
RootLayout (fonts, theme, <Navbar/>, <main max-w-[1280px] p-4>)
├── /            → redirect to /create
├── /create      → CreatePage
│   ├── GeneratePanel (left, 360 px)
│   │   ├── PresetGallery → PresetCard × N   (camera moves, hover plays a 2 s loop)
│   │   ├── ImageDrop
│   │   ├── PromptBox
│   │   ├── ModelSelect + DurationToggle
│   │   └── GenerateButton  ← primary, shows "$0.40"
│   └── ResultsGrid (right) → ClipCard × N | Skeleton | EmptyState
├── /edit        → EditIndex: EmptyState "Upload a video" or "Try the sample ad"
├── /edit/[clipId] → EditPage (shows one state at a time: idle → planning → ready → running → done | error)
│   ├── ClipPlayer  /  CompareView (once done: slider between before and after)
│   ├── ShotStrip   (thumbnails + timecodes, highlights the ranges the plan touches)
│   ├── EditPrompt  (textarea + QuickEdits chips: "15 s cut", "Captions", "9:16", "3 hooks" when flagged)
│   ├── PlanChecklist → PlanStepRow × N   (checkbox, tool icon, plain words, timecode range, est. cost)
│   ├── RunBar      (model used, total cost, primary Run / Keep)
│   ├── JobProgress (one row per step: done ✓ with a frame, current one shown as a skeleton)
│   └── VersionList (v1 original, v2 …; click to compare)
└── /library     → LibraryPage
    ├── LibraryFilter (All · Generated · Edited · Uploaded; ToggleGroup)
    └── ClipGrid → ClipCard (thumbnail, length, source, "Edit" ghost button)
```

The Navbar is identical on every page: wordmark · Create · Edit · Library · theme toggle. There's no language switch because the app is English-only for now; add one with the first non-English user.

## File tree, with what each file holds

```
web/
├── eslint/design-scale.mjs        copied from bangkok-envelope; rejects off-scale text, odd spacing, stray motion, accent misuse
├── e2e/edit.spec.ts               sample ad → stubbed plan → run → compare is visible; Run pressed twice starts one job
├── public/sample/ad.mp4           a 20 s sample ad (our own footage or CC0)
├── public/presets/*.mp4|jpg       one short loop and one poster per camera move
└── src/
    ├── app/
    │   ├── globals.css            the only place colours are defined: light + dark tokens (bg, surface, sunken, fg-1/2/3, line, accent, danger) and the 4 type sizes
    │   ├── tokens.test.ts         checks the contrast ratios; the type scale has 4 sizes at 1.25; checks the PALETTE twins
    │   ├── layout.tsx             fonts (IBM Plex Sans + Plex Mono), ThemeProvider, Navbar, main container
    │   ├── page.tsx               redirect('/create')
    │   ├── create/page.tsx        lays out GeneratePanel + ResultsGrid; holds no logic
    │   ├── edit/page.tsx          EmptyState with Upload (Vercel Blob client upload) or "Try the sample ad"
    │   ├── edit/[clipId]/page.tsx reads the clip from the library and renders <EditWorkspace/>
    │   ├── library/page.tsx       LibraryFilter + ClipGrid
    │   └── api/
    │       ├── generate/route.ts  validates the input → lib/fal.submit → { jobId }
    │       ├── plan/route.ts      lib/openrouter.plan(request, clip, model) → validatePlan → { steps, cost, model }
    │       ├── run/route.ts       validatePlan again (trust boundary) → lib/worker.runPlan(idemKey)
    │       ├── jobs/[id]/route.ts proxies the worker or fal status
    │       └── upload/route.ts    issues a Vercel Blob client-upload token; ≤100 MB, video/* only
    ├── components/
    │   ├── ui/                    shadcn primitives restyled to our tokens: button, input, textarea, checkbox, toggle-group, slider, skeleton, tooltip
    │   ├── shell/Navbar.tsx       the same on every page; the active link uses aria-current (grey underline, not the accent)
    │   ├── shell/ThemeToggle.tsx
    │   ├── shell/EmptyState.tsx   { title, body, action }, used everywhere
    │   ├── media/VideoThumb.tsx   poster + duration; plays on hover; keyboard focusable
    │   ├── media/Timecode.tsx     mm:ss.f in mono
    │   ├── create/GeneratePanel.tsx  owns the form state; one primary button
    │   ├── create/PresetGallery.tsx  grid of PresetCard; the selected one has aria-pressed (accent ring)
    │   ├── create/PresetCard.tsx
    │   ├── create/ImageDrop.tsx
    │   ├── create/PromptBox.tsx      textarea + character count; ⌘↵ submits
    │   ├── create/ModelSelect.tsx    options from lib/models.ts
    │   ├── create/ResultsGrid.tsx    newest first; a generating item shows as a skeleton card
    │   ├── edit/EditWorkspace.tsx    the state machine (idle/planning/ready/running/done/error); chooses which panels show
    │   ├── edit/ClipPlayer.tsx
    │   ├── edit/CompareView.tsx      a before/after slider, kept in sync by currentTime
    │   ├── edit/ShotStrip.tsx        scene thumbnails; the ranges the plan touches are outlined
    │   ├── edit/EditPrompt.tsx       textarea + QuickEdits
    │   ├── edit/QuickEdits.tsx       preset sentences that fill the prompt in; they don't run it
    │   ├── edit/PlanChecklist.tsx    skeleton rows while planning
    │   ├── edit/PlanStepRow.tsx      checkbox · icon · "Cut the pause at 0:04–0:06" · cost
    │   ├── edit/RunBar.tsx           "Planned by {model} · est. $0.62" + the primary button
    │   ├── edit/JobProgress.tsx      per step: ✓ + frame, current = skeleton, failed = danger text + "Use last good version"
    │   ├── edit/VersionList.tsx
    │   ├── library/LibraryFilter.tsx
    │   ├── library/ClipGrid.tsx
    │   └── library/ClipCard.tsx
    ├── hooks/
    │   ├── useJob.ts              polls /api/jobs/:id with backoff + jitter; stops on done/error; survives a refresh through the stored jobId
    │   └── useLibrary.ts          a localStorage list of clips {id, url, poster, duration, source, parentId}
    ├── lib/                       pure code, no React (lint enforces it)
    │   ├── presets.ts             the camera moves: id, label, promptSuffix, loop, poster
    │   ├── models.ts              fal ids for generate/edit + $/s; OpenRouter planner models
    │   ├── tools.ts               the LLM tool schemas (cut, trim, delete_range, reorder, speed, caption, reframe, ai_edit_segment)
    │   ├── plan.ts                types + validatePlan(raw, clip) → { steps, cost } | { error }
    │   ├── plan.property.test.ts  the invariants above, with fast-check
    │   ├── plan.golden.test.ts
    │   ├── cost.ts                estimate(steps, models) in dollars
    │   ├── fal.ts                 seam: submit(), status()
    │   ├── openrouter.ts          seam: plan()
    │   └── worker.ts              seam: runPlan(), getJob(); shared secret from env
    └── i18n/en.ts                 every user-facing string
```

## Build order

1. **Tracer bullet (6 Dec, morning):** `edit/[clipId]` with the sample ad → `/api/plan` → PlanChecklist → `/api/run` → the worker cuts → CompareView. Make it ugly but real, and deploy it.
2. **Generate + library (6 Dec, afternoon):** `/create`, `/library`, `ai_edit_segment` through fal.
3. **States (7 Dec, morning):** a skeleton, empty and error state for every view. Dark mode check. Lint + tests green.
4. **Demo (7 Dec, afternoon):** screenshots in both themes, the HyperFrames video, freeze at 20:00 UTC.
