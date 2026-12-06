# filmcraft-challenge

An original AI video studio in the style of Higgsfield: generate clips from an image and a prompt with camera-move presets. It adds one feature: **edit any video by describing the change**. An open-weight LLM on OpenRouter plans the edit, FilmCraft carries it out, and open edit models on fal regenerate short segments.

## Deadline and what to submit

- **Deadline:** 7 Dec 2026 23:59 UTC. Code freeze at 20:00 UTC that day.
- **Challenge:** post one public link to the clone with the added feature. The best product wins.
- **Job application** (Conviction Labs, founding product engineer). Required:
  1. **One link:** the deployed app.
  2. **Paxel report** from paxel.ycombinator.com, which is emailed about 15–30 min after upload, so start it early.
  3. **Send to:** nikunj [at] convictionlabs [dot] ai, or DM. The draft is shown in chat before anything is sent.
- **Not confirmed:** the brief's exact meaning of "FilmCraft" and "open model orchestrator". Our reading is `storytold/filmcraft` driven by an open LLM.

## Docs

- [Research brief](reports/Higgsfield%20FilmCraft%20challenge%20brief.md)
- [Brainstorm and top 5](docs/brainstorm.md)
- [System design](docs/system-design.md)
- [Frontend plan: hierarchy, file tree, rules](docs/frontend-plan.md)
- [Product spec for an AI builder](docs/product-spec.md)

## Real FilmCraft locally

The worker uses the real `filmcraft-cli` by default. The v0.21.0 macOS CLI is installed at `~/.local/opt/filmcraft-cli-0.21.0-macos-universal/filmcraft-cli` (release zip, SHA256 verified). Start it with:

```
FILMCRAFT_BIN="$HOME/.local/opt/filmcraft-cli-0.21.0-macos-universal/filmcraft-cli" DATA_DIR=worker/data-real npm --prefix worker start
```

This release has no Whisper, so captions and dead-air cuts are dropped with a note in the UI; trim, 2× speed and 9:16 reframe are verified end to end. `EDITOR_IMPL=fake` still selects the stub editor for tests.

Planner chain: DeepSeek (`deepseek-chat`, when `DEEPSEEK_API_KEY` is set) → OpenRouter free-model list (`OPENROUTER_API_KEY`) → deterministic rules. Landing stock footage is from Coverr (free licence).

## Dev server hiccups

If pages 500 with `Module not found: Can't resolve 'macro-….css'`, the Spectrum macro cache in `web/.next` is stale: stop the dev server, delete `web/.next`, restart with `npm --prefix web run dev -- -p 3100`.

## Plan

- **Day 1 (6 Dec):** the full path end to end. Upload, then an OpenRouter plan, then the worker running `filmcraft-cli`, then an export to Blob, then playback. Deploy to Vercel and the worker host the same day.
- **Day 2 (7 Dec):** an `ai_edit_segment` step through fal, the plan checklist, before/after compare, the generate page and library, the demo video, then the freeze.

## Not built

Accounts, payments, credits, lipsync, the full app gallery and generation from many models.
