# Brainstorm: open video studio with plain-language editing

## Opportunity

- **Product:** an original web studio in the style of Higgsfield. You can generate a clip from an image and a prompt with a camera-motion preset, and every result lands in your library. The added feature: upload a video, say what you want changed, and an open-weight LLM makes the edit. It works through FilmCraft (cuts, trims, reordering, captions, export) and through open models on fal that regenerate segments of 10 s or less.
- **Segment:** performance marketers and creators who cut short ads and Reels. This is also the judge's world: Conviction Labs builds marketing agents and AttentionGrab 1, a model that scores which 0–3 s opening holds viewers better.
- **Outcome users want:** turn raw footage into a better short ad in minutes, without opening a video editor.
- **Constraint:** about 2.5 days, solo, a Next.js app on Vercel plus one container worker. "Best product wins," so polish and the demo count as much as features.

## Ideas by perspective

### Product manager

1. **Edit by sentence:** "cut the dead air, make it 15 s, add captions" turns into a plan the agent carries out. This is the core of the added feature.
2. **Hook variants:** generate 2–3 alternative openings (reorder shots, regenerate the first 3 s) and rank them. Use AttentionGrab 1 through its MCP endpoint if it's reachable, otherwise a plain LLM rubric. This speaks directly to the judge's product.
3. **Generate → Edit in one click:** any clip in the library opens straight in the editor, so the clone and the added feature form one loop instead of two apps.
4. **Ad presets:** a few one-click jobs, such as 9:16 reframe, 15 s Reels cut, captions in brand style and a product close-up regenerated with fal.
5. **Cost before run:** show the estimated fal cost for each plan. This mirrors Higgsfield's cost on the Generate button and protects a public demo budget.

### Designer

1. **One prompt box over a shot strip:** the video is split into shot thumbnails, and the stretch the agent will touch is highlighted before it runs.
2. **Plan as a checklist:** the agent's steps (`razor at 3.5 s`, `delete shot 4`, `ai_edit 0–3 s "make the sky sunset"`) show as rows you can untick before you press Run.
3. **Before/after compare:** a slider or side-by-side view, with each edit saved as a version you can return to.
4. **Sample clip empty state:** "No video yet. Try the sample ad." Judges try it with one click.
5. **Live progress with real frames:** each step shows a preview frame from `render_frame` as it finishes, with skeleton shapes while it waits, never a spinner.

### Engineer

1. **Worker:** a container (Fly or Railway) that runs `filmcraft-cli` behind a small HTTP API with a shared secret, a working folder per job, and an allow-list of commands.
2. **Small tool set, not 650 commands:** the LLM gets about 8 tools (`import`, `cut`, `trim`, `reorder`, `caption`, `speed`, `ai_edit_segment`, `export`) that map onto FilmCraft commands. Fewer tools means fewer wrong calls from an open model.
3. **Open orchestrator you can swap:** OpenRouter with a model picker (for example Qwen, Kimi, Llama). The plan is plain JSON, so any model that can call tools works, and the app shows which model ran each plan.
4. **Edit plan as data:** keep the plan as JSON per version. Re-running a plan is deterministic, gives undo for free, and is safe to repeat with an idempotency key per job.
5. **fal through its queue:** submit, then poll from the client, so no Vercel function waits through a long render. Cap the clip length and the jobs per visitor for the public link.

## Top 5, prioritised

| # | Idea | Why it's first | Assumption to test |
|---|------|----------------|--------------------|
| 1 | Edit by sentence: open LLM → plan → FilmCraft (PM1 + Eng2 + Eng3) | This *is* the required feature; nothing else counts without it | An open model on OpenRouter can produce a correct plan from about 8 tools for common requests. Test with 10 sample prompts on day 1. |
| 2 | Plan checklist and shot strip before running (Des1 + Des2) | Makes the agent trustworthy and the demo readable; judges see what it will do | `filmcraft-cli` can report shot boundaries or the timeline state; if not, split shots with ffmpeg scene detection. |
| 3 | Generative segment edit via fal (Eng5) | The "AI" moment that a plain editor can't do; fits Higgsfield's Editing Room | Wan 2.7 edit or Lucy Edit returns a usable 3–10 s clip in under about 2 min at under $1. |
| 4 | Before/after compare and versions (Des3 + Eng4) | Cheap once plans are data; makes the result feel like a product | Re-importing the fal output into the FilmCraft timeline keeps sync and length. |
| 5 | Hook variants ranked (PM2) | The differentiator aimed at the judge | AttentionGrab's MCP endpoint is public and accepts clips; if not, fall back to an LLM rubric and label it honestly. |

The clone half stays thin on purpose: one generate screen (preset gallery, image, prompt, one fal video model, cost on the button) and a library grid. A sample clip is preloaded so the empty state has one action.

## Not building

Accounts, payments, a credit system, the full set of 94 apps, lipsync and multi-model generation. Each is one line in the README as "not built."
