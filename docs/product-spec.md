# Cutroom: product spec for an AI builder

Give this file to a coding agent as the brief. The design and code rules are in [frontend-plan.md](frontend-plan.md), and the backend is in [system-design.md](system-design.md).

## One sentence

Cutroom is a web video studio: you **generate** short clips from an image and a prompt with cinematic camera moves, and you **edit** any video by describing the change in plain English. An open-weight LLM turns your sentence into a checklist of edit steps, you approve it, and the FilmCraft editor plus open video models carry it out.

## Who it's for and the job

- **Who:** performance marketers and creators who make short ads and Reels.
- **The job:** "Turn this raw clip into a tighter, better-hooked 15 s ad in under 5 minutes, without opening a video editor."

## Done means

A judge opens the public link and needs no account. In under 3 minutes they can:
1. Click **Try the sample ad**.
2. Type "cut the dead air, make it 15 seconds, add captions" and press **Plan edit**. Within 10 s they see a checklist of steps, each with its time range and cost.
3. Untick one step and press **Run**. They watch each step finish, with a frame preview.
4. Drag the before/after slider, then press **Keep**. The result shows in Library as v2.
5. Optionally, on Create: pick a camera move, drop in an image, write a prompt, generate a clip, then open it in Edit.

## Screens

| Route | Purpose | Primary action |
|---|---|---|
| `/create` | Generate a clip from preset + image + prompt + model | **Generate · $x.xx** |
| `/edit` | Choose a video | **Try the sample ad** (Upload is secondary) |
| `/edit/[clipId]` | Describe → review plan → run → compare → keep | **Plan edit** → **Run** → **Keep** (one at a time) |
| `/library` | Every generated, uploaded and edited clip | none; each card has a ghost **Edit** button |

## The added feature, precisely

1. **Input:** a clip of 60 s or less, plus one sentence.
2. **Orchestrator:** an open-weight model on OpenRouter (the user can switch it; the default is chosen by a 10-prompt test) is given 8 tools: `cut`, `trim`, `delete_range`, `reorder`, `speed`, `caption`, `reframe`, `ai_edit_segment`. It returns tool calls only.
3. **Validation:** `validatePlan` drops any range outside the clip and any AI segment over 10 s. If it rejects the plan, the error goes back to the model once.
4. **Review:** the steps show in plain words with timecodes and cost. The user can untick any step.
5. **Run:** the worker maps each step to an allow-listed `filmcraft-cli` command. `ai_edit_segment` sends that stretch to fal (Wan 2.7 edit or Lucy Edit) and re-imports the result. The worker always exports as the last step.
6. **Result:** a new version in Blob, a before/after compare, and Keep or Undo. Each plan records which model produced it.

## Look and feel

- **Feel:** a dark-first film studio. Calm grey surfaces, and the footage supplies the colour.
- **Accent:** one, tungsten orange, and only on the action to take.
- **Type:** IBM Plex Sans, with Plex Mono for timecodes. Four sizes (12/15/19/24).
- **Spacing and effects:** 8-pt spacing. No shadows, gradients or glows.
- **Motion:** only the 150 ms button press.
- **States:** skeletons, never spinners. Every empty view explains itself and offers one action.
- **Themes:** light and dark both pass WCAG AA.

## Not in scope

Accounts, payments, a credit system, lipsync, a gallery of many apps, multi-model generation and non-English text.

## Risks the builder must respect

- FilmCraft is a Rust alpha that can't run on Vercel; it lives on a container worker.
- There's a fal spend cap of $20 a day and 3 AI edits per visitor.
- "FilmCraft" and "open model orchestrator" are our readings of the brief, not confirmed.
