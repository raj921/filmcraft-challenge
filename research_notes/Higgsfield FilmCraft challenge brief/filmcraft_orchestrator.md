# FilmCraft and "open model orchestrator": what the challenge means and what to build in 2 days

Research date: 2026-12-05. All prices and facts are as the cited pages showed them on that date. They can change.

## What is FilmCraft?

### Takeaway
"FilmCraft" almost certainly means **storytold/filmcraft**. It is an open-source, agent-drivable, non-linear video editor written in Rust, from the ArtCraft team. It is licensed MIT OR Apache-2.0. It has no AI model of its own, but it ships a CLI, a JSON control channel and an **MCP server** that expose 650+ editing commands. No Higgsfield feature, Hugging Face model or arXiv paper called "FilmCraft" was found.

### Cited Findings
- **storytold/filmcraft** (the main candidate). The README calls it a free, open-source, professional NLE in pure Rust that runs on macOS, Windows, Linux and in the browser via WASM, and says it is in alpha. It is dual-licensed MIT or Apache-2.0, and the ArtCraft name and logos are under a separate brand licence. — [README](https://raw.githubusercontent.com/storytold/filmcraft/main/README.md), [repo](https://github.com/storytold/filmcraft)
- The README has a "Built for agents" section. It says "The UI, the CLI, a JSON control channel and an MCP server all dispatch the same commands", that there are more than 650 engine commands, and that the screenshots were built "by an agent driving the running app". — [README](https://raw.githubusercontent.com/storytold/filmcraft/main/README.md)
- Its own AI features are "Few so far; speech to text is optional and off by default." It has its own codecs (H.264, HEVC, ProRes, AV1 and others) with no FFmpeg, and it imports and exports OTIO, FCPXML, EDL and AAF. — [README](https://raw.githubusercontent.com/storytold/filmcraft/main/README.md)
- The README's self-reported status is "Ready for real work" at about 56%. Known gaps are speed on large footage and limited Windows/Linux testing. — [README](https://raw.githubusercontent.com/storytold/filmcraft/main/README.md)
- The MCP server runs with `filmcraft-cli mcp`, in three modes:
  - live: drives the open window
  - headless: `--headless`, `--demo` or `--project p.fcproj`
  - bridge (deprecated): `--bridge 127.0.0.1:9886`

  Tools: `command_list`, `command_run`, `command_batch`, `doc_inspect`, `render_preview`, `project_inspect`, `sequence_inspect`, `media_import`, `render_frame`, plus `ui_*` tools in bridge mode. Register it with `claude mcp add filmcraft-headless -- .../filmcraft-cli mcp --demo`. There is no folder confinement yet. — [docs/agents.md](https://raw.githubusercontent.com/storytold/filmcraft/main/docs/agents.md)
- The CLI works without MCP:
  - `filmcraft-cli --project p.fcproj --save import a.mov b.wav`
  - `... exec timeline.razor seconds=3.5`
  - `... export out.mp4`
  - `filmcraft-cli run script.jsonl` for batches

  Output is JSON. Exit codes are 0 on success, 1 on command failure and 2 on usage error. — [docs/agents.md](https://raw.githubusercontent.com/storytold/filmcraft/main/docs/agents.md)
- The control protocol is JSON lines over TCP on 127.0.0.1 and needs `FILMCRAFT_CONTROL_TOKEN`. Methods include `engine.execute` and `ui.click`. Time is in ticks (254,016,000,000 per second), but commands also accept `seconds`, `frame` or `timecode`. — [docs/agents.md](https://raw.githubusercontent.com/storytold/filmcraft/main/docs/agents.md)
- The product page lists it as "In development", version 0.21.0, free, for macOS, Windows, Linux and FreeBSD. — [getartcraft.com/apps/filmcraft](https://getartcraft.com/apps/filmcraft)
- **ArtCraft**, the sibling app from the same team, is an open-source (MIT/Apache-2.0) desktop "IDE" for AI image and video. Its catalog has 62 models (Seedance, Kling, Veo and others). The README does not mention fal, Replicate, Higgsfield, Wan, local models or an MCP/API. — [ArtCraft README](https://raw.githubusercontent.com/storytold/artcraft/HEAD/README.md)
- One review says ArtCraft's "open source" is mostly an open client: generation runs on outside servers and defaults to ArtCraft's paid credits. — [andrew.ooo review](https://andrew.ooo/posts/artcraft-review-open-source-ai-ide-for-artists/)
- Community add-ons:
  - kjranyone/filmcraft-agent-skills: agent skills for Claude Code and Cursor. — [GitHub](https://github.com/kjranyone/filmcraft-agent-skills)
  - midasmatterhorn/filmcraft: a fork or copy. — [GitHub](https://github.com/midasmatterhorn/filmcraft)
  - An MCP setup guide. — [aiidelist](https://aiidelist.com/blog/filmcraft-mcp), [varg.ai](https://varg.ai/how-to/skills/filmcraft-mcp)
- A different, unrelated product also called "FilmCraft" has a listing on Filmora's site and VideoHelp. I did not check whether it is a separate product or the same Rust editor. — [videohelp](https://www.videohelp.com/software/FilmCraft), [filmora review](https://filmora.wondershare.com/video-editor-review/filmcraft-review.html)
- Higgsfield: a search for "Higgsfield FilmCraft" found no feature with that name. The closest Higgsfield product is Cinema Studio 4.0. — [Higgsfield Cinema Studio](https://higgsfield.ai/ai-cinematic-video-generator)

### Inferences
- The challenge most likely asks for an LLM agent that calls FilmCraft's MCP or CLI tools to cut, trim, grade, caption and export a real video. "Edit a video using FilmCraft" fits this agent-native NLE far better than any model.
- FilmCraft does no generative editing. A generative step, such as restyling a clip or replacing an object, would come from a hosted video-edit model. The agent would place the result back on the FilmCraft timeline with `media_import`.
- FilmCraft is a native Rust binary that has to be built (`cargo`, Rust 1.95+), so it cannot run inside a Vercel serverless function. A Next.js app on Vercel would need a separate worker, such as a VM or container, that runs `filmcraft-cli` headless. The other option is to run it locally and demo from there.

### Gaps
- I did not find the original challenge text, so the reading above is inferred.
- I did not confirm whether a prebuilt `filmcraft-cli` binary is published in GitHub Releases. The product page shows downloads for the desktop app only.
- I did not check the WASM build's headless or agent abilities, which could matter for running it in a browser.

## What does "open model orchestrator" likely refer to?

### Takeaway
No project literally named "Open Model Orchestrator" exists. I found two plausible readings:
- **(a)** an open-source agent harness, such as Goose or OpenCode, driving FilmCraft's MCP server with an open-weight LLM (Qwen, Kimi, DeepSeek or GLM through OpenRouter or a local runtime). This is the best fit, because FilmCraft exposes MCP.
- **(b)** Higgsfield's **open-higgsfield**, a Next.js 16 app that routes requests across about 38 image and video models, and which Higgsfield's CEO frames as an "orchestrator".

### Cited Findings
- Searching the exact phrase "open model orchestrator" returned no project with that name. The results were Livepeer "orchestrator" GPU nodes, the Orchestra-o1 paper and generic articles. — [Livepeer docs](https://docs.livepeer.org/v2/orchestrators/concepts/architecture), [Orchestra-o1](https://huggingface.co/papers/2606.13707.md)
- Higgsfield's CEO describes the company as "a fast moving orchestrator": it takes open and closed models and wraps them in presets, prompting and model routing. — [Sacra interview](https://sacra.com/research/alex-mashrabov-higgsfield-ai-video-production/), [Sacra](https://sacra.com/chat/h/6dd107a7-5d47-46e4-b298-08d77ed5afb9/)
- **open-higgsfield** (dated September 23, 2026), as reported by AlphaSignal:
  - a Next.js 16 reference app for Higgsfield's newly public generation API, with 38 models (8 image and 30 video), including **Seedance 2.5 Edit and Extend**, Kling 3, Wan, LTX, MiniMax and Qwen
  - keys are stored in httpOnly cookies, and uploads go to Vercel Blob
  - prices are shown before you submit. Example: a 5-second Seedance 2.5 clip costs about $0.495, and "Requests above $5 require a second confirmation."
  - the founder is offering $50K to anyone who ships a real product on the Higgsfield API

  — [AlphaSignal](https://alphasignal.ai/news/higgsfield-opens-its-studio-code-and-offers-50k-to-builders); repo as cited there: [github.com/wide-trace/open-higgsfield](https://github.com/wide-trace/open-higgsfield)
- ComfyUI ran an #OpenSourceHiggsfield challenge in October 2026, with $25K for open-source rebuilds of Higgsfield apps using open weights in ComfyUI. Winners were announced November 10. — [jutsuhq/open-source-higgsfield](https://github.com/jutsuhq/open-source-higgsfield), [mindstudio](https://www.mindstudio.ai/blog/higgsfield-global-film-festival)
- Open-source agent hosts for open models:
  - **Goose** (Apache-2.0) is built around MCP and works with local models. — [dev.to review](https://dev.to/pickuma/goose-cli-review-blocks-open-source-agent-after-the-linux-foundation-handoff-4ail), [MarkTechPost](https://www.marktechpost.com/2026/09/18/best-open-source-agent-harnesses-for-local-llms-in-2026/?noamp=mobile)
  - **OpenCode** (MIT) has MCP built in, and Thoughtworks says teams pair it with open-weight models. — [Thoughtworks Radar](https://www.thoughtworks.com/radar/tools/opencode)
  - **OpenHands** (MIT) is another option. — [OpenHands blog](https://www.openhands.dev/blog/open-source-ai-coding-agents)

### Inferences
- The most defensible build covers both readings:
  - Next.js UI → server route → an agent loop running an **open-weight LLM through OpenRouter**, using the plain OpenAI-compatible tool-calling API with no extra framework
  - the agent calls FilmCraft's tools, through MCP or by shelling out to `filmcraft-cli`, for cuts, trims and export
  - for generative edits, it also calls a hosted **open-weight video-edit model** (Wan or LTX on fal) and imports the result back into the timeline

  This makes the "orchestrator" open in two ways: the LLM is open-weight, and the video models are open.
- If the brief comes from Higgsfield (the folder name suggests it does), forking open-higgsfield as the UI shell saves the most time. Higgsfield's API is not an open-model API, though. Its catalog mixes closed models (Seedance, Kling) with open ones (Wan, LTX, Qwen).

### Gaps
- I could not confirm that `wide-trace/open-higgsfield` is Higgsfield's official org, or what licence it uses. The only source is AlphaSignal.
- I found no official Higgsfield press release or API docs page with endpoint details.
- I could not find the challenge's own definition of "open model orchestrator". **Ask the organiser** if possible.

## Which open video-editing models are callable over HTTP from Next.js, with what cost and latency?

### Takeaway
fal.ai has the most edit endpoints in one place. All of them can be called from Next.js with `@fal-ai/client` and `fal.subscribe(...)`. The cheapest is Lucy Edit Fast at $0.04/s for 720p. Wan 2.7 edit-video costs $0.10/s at 720p and $0.15/s at 1080p, for 2–10 s clips. LTX-2 Retake costs $0.10/s. Replicate hosts Wan 2.7 VideoEdit and Lucy Edit 2. Truly open weights are clear only for Wan VACE, LTX and Lucy-Edit-Dev, and Lucy-Edit-Dev is non-commercial.

### Cited Findings
| Model | Host / endpoint | Price | Limits / latency | Weights |
|---|---|---|---|---|
| Wan 2.7 edit-video | fal `fal-ai/wan/v2.7/edit-video` | $0.10/s 720p, $0.15/s 1080p | input 2–10 s MP4/MOV, max 100 MB; has `reference_image_url` and `audio_setting:"origin"` | fal page does not state this — [fal](https://fal.ai/models/fal-ai/wan/v2.7/edit-video/llms.txt) |
| Wan 2.7 VideoEdit | Replicate `wan-video/wan-2.7-videoedit` | not checked | 2–10 s mp4/mov | — [Replicate](https://replicate.com/wan-video/wan-2.7-videoedit) |
| Wan VACE (2.1/2.2) | fal `fal-ai/wan-vace`, `fal-ai/wan-vace-apps/video-edit` | $0.20 per video (base VACE) | not stated | Wan VACE is open-weight (from Wan's own releases, not re-checked here) — [fal wan-vace](https://fal.ai/models/fal-ai/wan-vace/llms.txt), [fal video-edit](https://fal.ai/models/fal-ai/wan-vace-apps/video-edit) |
| Editto / Ditto (VACE-based) | fal `fal-ai/editto` | $0.04–0.08/s (480p–720p), 16 fps | — | HF weights are cc-by-nc-sa-4.0 (non-commercial) — [fal](https://fal.ai/models/fal-ai/editto/llms.txt), [HF](https://huggingface.co/QingyanBai/Ditto_models) |
| Lucy Edit Fast | fal `decart/lucy-edit/fast` | $0.04/s 720p | page claims edits "in just 10 seconds"; no max duration stated | not stated — [fal](https://fal.ai/models/decart/lucy-edit/fast/llms.txt) |
| Lucy Edit Pro | fal `decart/lucy-edit/pro` | $0.10/s 480p, $0.15/s 720p | — | — [fal](https://fal.ai/models/decart/lucy-edit/pro/llms.txt) |
| Lucy Edit 2 | Replicate `decart/lucy-edit-2` | not checked | keeps motion and temporal consistency | — [Replicate](https://replicate.com/decart/lucy-edit-2) |
| Lucy-Edit-Dev | HF `decart-ai/Lucy-Edit-Dev` (fal has `decart/lucy-edit/dev`) | self-host | Wan2.2 5B base, example uses 81 frames at 480×832; VRAM not documented | **open weights, non-commercial licence** — [HF](https://huggingface.co/decart-ai/Lucy-Edit-Dev), [fal dev](https://fal.ai/models/decart/lucy-edit/dev/api) |
| LTX-2 Retake (targeted re-generation of a time span) | fal `fal-ai/ltx-2/retake-video` | $0.10/s | — | LTX is an open-weight family — [fal](https://fal.ai/models/fal-ai/ltx-2/retake-video), [LTX pricing](https://docs.ltx.io/pricing.md) |
| JoyAI-Video-Edit | HF / GitHub only | self-host | — | Apache-2.0 — [HF](https://huggingface.co/jdopensource/JoyAI-Video-Edit) |
| Seedance 2.5 Edit/Extend (closed) | Higgsfield API via open-higgsfield | about $0.495 per 5 s Seedance 2.5 generation (edit price not given) | — | closed — [AlphaSignal](https://alphasignal.ai/news/higgsfield-opens-its-studio-code-and-offers-50k-to-builders) |

- Lucy 2.5 real-time editing on fal: about $0.04 per processed second. — [fal learn](https://fal.ai/learn/tools/real-time-video-editing-with-ai)
- fal's own roundup of video-to-video APIs for 2026. — [fal learn](https://fal.ai/learn/tools/best-video-to-video-apis-2026)

### Inferences
- A 2-day budget is small. Ten test edits of 5 s each on Wan 2.7 at 720p cost about $5. On Lucy Edit Fast they cost about $2.
- Most hosted edit models cap clips at about 10 s. The agent should cut a short segment in FilmCraft (razor plus export of that range), send only that segment to the edit model, and splice the result back. This is the natural "orchestration" story.
- fal's queue API (`fal.subscribe`) handles the polling. For Vercel, submit with `fal.queue.submit` and use a webhook or client polling, so the request does not hit the function timeout.

### Gaps
- I found no measured per-clip latency for any edit endpoint, apart from Lucy Fast's "10 seconds" marketing claim. Measure it on day 1.
- I did not check Replicate prices for Wan 2.7 VideoEdit or Lucy Edit 2.
- I did not check the open-weights licence of the Wan 2.7 edit model on the fal page. Earlier Wan releases were Apache-2.0, but this is not confirmed for 2.7.
- I did not research HunyuanVideo edit variants or a Runway Aleph-like open model beyond the models above.

## Any connection between FilmCraft, Conviction Labs, and Nikunj?

### Takeaway
I found no connection. Conviction Labs builds marketing agents, evals and post-trained models. Its site names no individuals and mentions neither FilmCraft nor Higgsfield. I could not confirm a "Nikunj" at Conviction Labs.

### Cited Findings
- Conviction Labs (Conviction Intelligence, Inc.) says it is "Making marketing verifiable". It builds agents, evals, benchmarks and custom post-trained models for performance-marketing teams. — [convictionlabs.ai](https://convictionlabs.ai)
- Its products:
  - **Wallfacer**: shows competitor Meta ads and can be queried from Claude, ChatGPT or Grok.
  - **AttentionGrab 1**: post-trained from "Inkling 2 Mini". It predicts which of two 0–3 s video openings will get the higher 3-second Reels hook rate, and reports 87.0% accuracy on 483 held-out pairs. It has a playground and an **MCP endpoint**.

  — [convictionlabs.ai](https://convictionlabs.ai)
- The site lists OpenRouter, NVIDIA Inception, Google for Startups, ElevenLabs Grants and Exa as supporters, and says "We are not hiring yet." — [convictionlabs.ai](https://convictionlabs.ai)
- Searching for "Nikunj" with Conviction found unrelated people only (for example, Nikunj Doshi on dev.to, who builds a trading MCP). Nothing ties any of them to convictionlabs.ai. — [dev.to/nikunjdoshi](https://dev.to/nikunjdoshi)
- Do not confuse Conviction Labs with Conviction, the VC firm run by Sarah Guo. — [ai.engineer](https://ai.engineer/orgs/conviction)

### Inferences
- If the challenge comes from Conviction Labs, two angles would be on-theme for them:
  - **OpenRouter** as the "open model" router for the LLM.
  - Their **AttentionGrab MCP**, used to score the first 3 seconds of the edited video. The agent could edit two hook variants in FilmCraft, then have AttentionGrab pick the stronger one. This is speculative, but it fits their product.

### Gaps
- No source names Conviction Labs' staff. Nikunj's role is not verified.
- I did not check whether the AttentionGrab MCP endpoint is public or what auth it needs.

## Concrete 2-day build options (summary for the report writer; all items cited above)
1. **Recommended.** Next.js UI → API route → agent loop using an open-weight LLM on OpenRouter with tool calling. The tools wrap `filmcraft-cli`: import, `exec timeline.razor`, trim, color and caption commands, and export. One more tool calls fal `fal-ai/wan/v2.7/edit-video` or `decart/lucy-edit/fast` for generative edits on a segment of 10 s or less, then re-imports the result. `filmcraft-cli` runs on a local machine or a container worker, not on Vercel serverless.
2. **MCP-native.** Run Goose or OpenCode with an open model and the `filmcraft-cli mcp --headless` server registered. Fastest to demo, but there is less of your own app to show judges.
3. **Higgsfield-flavoured.** Fork open-higgsfield (Next.js 16) for the UI and model routing. Add a "FilmCraft edit" step via the CLI worker, and use Seedance 2.5 Edit, Wan or LTX for generative changes. It fits if the brief is Higgsfield's $50K API push, but its model catalog is not fully open.
