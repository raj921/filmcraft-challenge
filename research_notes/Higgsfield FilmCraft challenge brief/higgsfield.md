# Higgsfield AI (higgsfield.ai): product brief as of December 2026

Research date: 2026-12-05. Where a claim rests only on a search-engine summary and not on a page I fetched, it is marked "(search snippet)". Older info is marked with its date.

## Q1. Core features and UX flows. Which are the signature ones?

### Takeaway
Higgsfield began in 2025 as a camera-motion-preset video app and has grown into an all-in-one suite. It has ~94 one-click "Apps", the Soul image models, Cinema Studio (now 4.0, an agent that produces edited scenes), Popcorn storyboards, Lipsync Studio, and a new video-to-video "Editing Room" (Nov 2026). The signature pattern throughout is "pick a preset or app, add an image or prompt, generate". Cinema Studio and camera-motion presets are the flagship identity.

### Cited Findings
**Workspaces and studios (official llms.txt index):**
- Create Image (/image), Create Video (/ai/video), Character / Soul ID, Cinema Studio workspace, Lipsync Studio ("talking avatar and lip-sync clips"), AI Influencer Studio, Mixed Media, Moodboard, Chat, Upscale, Animate ("animate existing assets and smart replacement"), Video Edit, Keyframes, Draw to Edit and Draw to Video (both use `model=veo-instruct`), Storyboard Generator (Popcorn) — [higgsfield.ai/llms.txt](https://higgsfield.ai/llms.txt)
- App collections: Professional (camera-motion: shots, angles, transitions), Enhance & Style, Face & Identity, Video Editing, Ads & Products, Games & Characters, Trending Templates, Most Popular, New, Banana Boutique, Banana Arcade. Other collections: Swaps, Realistic Ads, VFX, ASMR, Art Styles, Viral, Japanese, 3D. The index lists 94 apps — [llms.txt](https://higgsfield.ai/llms.txt)
- Example apps: Angles 2.0 ("any angle view of an image"), Relight, Shots ("nine shots from one image"), Recast (character swap for video), Face Swap, Click to Ad (video ads from a product link), Headshot Generator, Expand Image, Background Remover, Video Background Remover, Color Grading — [llms.txt](https://higgsfield.ai/llms.txt)
- The homepage (Dec 2026) promotes these products: Higgsfield Isekai, Genjutsu, Editing Room, Seedance 2.5, Seed Audio 1.5, Supercomputer ("Agent powered by Fable 5.2"), Higgsfield MCP for Claude, Arena (blind-vote model leaderboard), Shorts Studio ("Create videos with your character, voice, and style"), Ads Studio ("static ads, videos and short dramas"), Content Factory, Games, Higgsfield Originals, Commercials, and a GPU cloud computer for Unreal, Blender and Houdini. Feed cards carry "View" and "Recreate" (remake-this-trend) buttons — [higgsfield.ai](https://higgsfield.ai)

**Cinema Studio 4.0 (flagship, current):**
- Billed as "A full film production inside one agent". You set genre, camera, pacing and cast in one panel and get an edited scene, not a raw clip. Output runs up to 1 minute in native 4K — [Cinema Studio 4.0](https://higgsfield.ai/ai-cinematic-video-generator)
- Montage Pacing has four options (Chaotic, Dynamic, Calm, Single Shot) and builds the cuts in. Genres: General, Action, Epic, Drama, Comedy, Horror. An "era" slider regrades film stock, halation and colour. Up to 50 references per generation. AI Cast keeps an actor's identity and wardrobe across scenes. The UI has three tabs: Genre, Camera control, Tempo — [same](https://higgsfield.ai/ai-cinematic-video-generator)
- Camera moves are "#" tags. You type them in the prompt or pick them from a library, and can stack several to run in sequence. The page also lists colour grading presets, scene building (locations, props, per-character emotion), and the "Mr. Higgs" assistant, which picks the camera, lights the scene, writes prompts and splits a script into shots. The model can be chosen per shot. The page says "No timeline, no post." — [same](https://higgsfield.ai/ai-cinematic-video-generator)

**Camera-motion presets (the original signature, 2025):**
- In the 2025 Create Video flow, the selected motion is highlighted. "Change" opens a gallery of camera motions, each with a small preview, and "Mix" combines motions. You upload a start image (optional end frame), write a prompt, and can toggle "Enhance" to auto-expand the prompt for that motion. Duration was 3 or 5 s, output 720p MP4 at 30 fps (article dated May 3, 2025) — [Kapwing](https://www.kapwing.com/resources/how-to-use-higgsfield-ai-video-generator/)
- Named motions include dolly, crash zoom, bullet time and FPV drone, plus "Iconic Scenes" templates — [Kapwing](https://www.kapwing.com/resources/how-to-use-higgsfield-ai-video-generator/); [CapCut review](https://www.capcut.com/resource/higgsfied-ai-video-generators) (search snippet)
- The WAN camera-control guide advertises 20+ presets, "from dolly zooms to FPV drone sweeps" — [Higgsfield blog](https://higgsfield.ai/blog/WAN-AI-Camera-Control-Your-Guide-to-Cinematic-Motion) (search snippet)

**Soul (image model family):**
- Soul launched mid-2025 as preset-based image generation, with 50+ curated presets and 4 images per run. A July 2025 post added 20 experimental presets. Current members: Soul 2.0, Soul Cinema (cinematic stills), Soul Cast (AI actor builder), and Soul ID (a consistent character trained from your photos) — [llms.txt](https://higgsfield.ai/llms.txt); [Soul blog post, Jun 2025](https://higgsfield.ai/posts/50ogWiu9kVYbWw3spQjWIR) (search snippet)
- Soul's suggested pipeline is "animate with Camera Motion, enhance with VFX, narrate with Speak" — [Higgsfield blog](https://higgsfield.ai/blog/50ogWiu9kVYbWw3spQjWIR) (search snippet)

**Popcorn (storyboards):**
- Launched Oct 23, 2025. It generates coherent sequences of up to 8 frames that keep the same character. Manual mode lets you control each frame. Auto mode builds the board from one prompt and lets you pick 4, 6 or 8 shots. A finished board can be sent to Cinema Studio to become video — [Help center](https://higgsfield.ai/creator-hub/help-center/ai-models/how-do-i-use-popcorn); [HitPaw](https://www.hitpaw.com/ai-model-tips/higgsfield-popcorn.html); [script-to-storyboard](https://higgsfield.ai/blog/script-to-storyboard-ai) (search snippets)

**Speak and Lipsync:**
- Speak turns written text into a talking-avatar video, with the voiceover synced to the face. It now lives as "Lipsync Studio" — [Pollo review](https://pollo.ai/hub/higgsfield-ai-review) (search snippet); [llms.txt](https://higgsfield.ai/llms.txt)

**Scale context:**
- Higgsfield raised a $400M Series B at a $5.4B valuation (Aug 2026), up from $1.3B in Jan 2026. It reports ~$700M annualised revenue and 30M+ users (32M+ users and ~1M paying subscribers by Sep 2026). User counts vary by source — [TNW](https://thenextweb.com/news/higgsfield-series-b-400m-5-4bn-valuation-700m-revenue); [TechCrunch Jan 2026](https://techcrunch.com/2026/01/15/ai-video-startup-higgsfield-founded-by-ex-snap-exec-lands-1.3b-valuation/); [SiliconANGLE](https://siliconangle.com/2026/08/17/higgsfield-raises-400m-at-5-4-billion-valuation-to-scale-video-and-image-generation-platform/) (search snippets)

### Inferences
- The most reusable core for a 2-day clone is a preset gallery (camera motions or effect templates, each with a looping preview), an image-to-video run with an optional prompt and an Enhance toggle, and a history/assets grid. That is the 2025 Higgsfield loop, and it still underlies Apps and Cinema Studio.
- "Recreate" on the feed cards (remix someone else's generation with its settings prefilled) is a cheap, high-value social feature to copy.

### Gaps
- I found no first-party description of the current Speak UI, or of the "Isekai", "Genjutsu" (only that it powers Swap person) and "Mixed Media" internals.
- I could not render the logged-in app, so the current exact layout comes from older tutorials.

## Q2. Which underlying models does it wrap?

### Takeaway
Higgsfield is mainly an aggregator. Its video models are Sora 2, Veo 3.1, Kling (3.0, Kling 4.0 on the homepage), Seedance 2.0/2.5, Wan 2.6/3.0, MiniMax, Grok Imagine and MAGI-2. Its image models are Nano Banana Pro/2, FLUX 2, GPT Image 1.5 and Seedream 5.0. Its own models are Soul, Soul Cinema, Soul Cast, Genjutsu and Angles. The model can be picked per generation.

### Cited Findings
- Video models listed: Sora 2, Veo 3.1 (native audio), Kling 3.0, WAN 2.6 (native audio), Seedance 2.0 (multi-shot), Grok Imagine (xAI). Image models listed: Nano Banana Pro, Nano Banana 2, FLUX 2, GPT Image 1.5, Seedream 5.0, Soul 2.0, Soul Cinema, Soul Cast — [llms.txt](https://higgsfield.ai/llms.txt)
- The Dec 2026 homepage names Seedance 2.5, Seedance 2.0, Seed Audio 1.5, Wan 3.0, Kling 4.0, MiniMax H3, MAGI-2, an unattributed "Black Falcon" on the Arena board, and Fable 5.2 as the Supercomputer agent model. Veo and Sora were not visible on the homepage — [higgsfield.ai](https://higgsfield.ai)
- Third-party reviews: mid-2026 lineup was Seedance 2.0, Kling 3.0, Veo 3.1, Sora 2, Wan 2.6; Oct 2026 lineup was Kling 3.0, Seedance 2.5, Veo 3.1 — [The Rundown](https://www.therundown.ai/tools/higgsfield); [Zeely](https://zeely.ai/blog/higgsfield-ai-review/) (search snippets)
- Draw to Edit and Draw to Video use `model=veo-instruct` in the URL — [llms.txt](https://higgsfield.ai/llms.txt)
- The platform claims "35+ models and tools". Editing Room labels tool versions "Angles V2" and "Genjutsu V1" — [Editing Room blog](https://higgsfield.ai/blog/higgsfield-editing-room)
- Cinema Studio offers "Higgsfield's own models … along with Seedance and other leading video models", chosen per shot — [Cinema Studio](https://higgsfield.ai/ai-cinematic-video-generator)

### Inferences
- A clone can sit on one aggregator API (e.g. fal.ai or Replicate) exposing Kling, Wan, Seedance, Veo and MiniMax, and put a model dropdown on top. Camera "presets" are mostly prompt templates plus model camera-control parameters (Wan and Kling support camera prompts).

### Gaps
- Which model each App uses is not published. The Kling 4.0 and Wan 3.0 version names come only from homepage cards. I did not verify them against vendor announcements.

## Q3. Pricing and credits

### Takeaway
Pricing is a credit subscription. Free gets 0 credits and selected models only. Starter is $19/mo for 270 credits, Plus $59/mo for 1,200, and Ultra $129/mo for 3,000 (larger Ultra tiers have 6k and 9k credits). Team and Scale are per seat. Per-generation cost depends on model, duration and resolution, and is shown on the Generate button.

### Cited Findings
- Official US pricing (page updated 2026-12-05). Free: 0 credits, selected models, 1 concurrent generation. Starter: 270 credits, $19/mo. Plus: 1,200 credits, $59/mo or $30/mo billed annually. Ultra: 3,000 credits, $99 the first month then $129/mo, or $45/mo annually. Ultra 6,000: $250/mo. Ultra 9,000: $375/mo. Team: 2–9 seats, 1,000 credits/seat, $60/mo. Scale: 5–15 seats, 2,500 credits/seat, $119.99/mo. Enterprise: custom — [pricing.md](https://higgsfield.ai/pricing.md)
- Plans include "Unlimited" access windows (7/14/30/365 days) on certain models, only on higgsfield.ai, not via MCP/CLI, Canvas or Supercomputer. The page lists no per-model credit costs, and gives Team's minimum seats as 2 in the table but 3 in the FAQ — [pricing.md](https://higgsfield.ai/pricing.md)
- Third parties put premium models (Sora 2, Veo 3.1) at about 40–70 credits per generation. Older plan structures (Basic/Pro/Max at $5–$9, $23–$29, $59–$79) appear in other reviews and are outdated — [The Rundown](https://www.therundown.ai/tools/higgsfield); [layer3labs](https://www.layer3labs.io/guides/higgsfield-ai-pricing) (search snippets)
- Editing Room costs 3–20 credits per second, by tool and quality, multiplied by batch size, per Higgsfield's price table as of Dec 1, 2026 (affiliate source). The first 60 s of editing are advertised as free — [aliteq](https://aliteq.com/higgsfield-editing-room) (search snippet)

### Inferences
- To mimic this cheaply: a credits balance in the header, a cost estimate on the Generate button (model × seconds × resolution × batch), and a debit when the job completes.

### Gaps
- There is no official per-model credit table. Prices vary by region and promotion.

## Q4. Video-edit features, and "FilmCraft"

### Takeaway
Higgsfield now has real video editing. Editing Room (Nov 21, 2026) is a shot-based video-to-video editor with six tools, and there are also Video Edit, Animate, Recast and Draw to Video. I found no product called "FilmCraft" at Higgsfield. The closest things are Cinema Studio 4.0 and the Editing Room.

### Cited Findings
- **Editing Room (blog dated Nov 21, 2026).** Upload a video of up to 10 minutes and it auto-splits into shots. Tools:
  - Swap person (via Genjutsu; multiple shots; 2–30 s)
  - Change angle (one shot; 2–15 s)
  - Change location (multiple shots; 2–30 s)
  - Move camera (push-in, pan or orbit on a static shot; 2–15 s)
  - Relight (Presets, Custom light direction/colour/brightness/diffuse/"Add light", or Prompt; 2–15 s)
  - Edit with prompt (paint a mask with a Brush, describe the change; 2–30 s)

  — [Editing Room blog](https://higgsfield.ai/blog/higgsfield-editing-room)
- **Editing Room UX.** Click the lane above the video to add an edit segment, and drag its edges to set start and end. "Cut here" splits a shot. Pick a tool in the left panel, then Generate. Edits appear as a track above the video, and a "Generating (N)" button tracks progress. Results can be compared in History, with Split, Compare and Final preview modes. Projects autosave, Export downloads the file, and saved projects live in "My videos". Quality options are 480p, 720p and 1080p, plus a batch size. Cost is shown on the Generate button — [same](https://higgsfield.ai/blog/higgsfield-editing-room)
- Other edit surfaces: Video Edit ("scene and shot changes in video"), Animate (smart replacement), Draw to Video (sketch-guided, veo-instruct), the Recast app (character swap for video), the Video Background Remover app, and a "Video Editing" app collection ("cutting, syncing, and editing video") — [llms.txt](https://higgsfield.ai/llms.txt)
- Reported but not verified: "Higgsfield Miracle" promises real-time editing of any clip as editable layers, with no architecture, release date or limits disclosed — [Wccftech](https://wccftech.com/higgsfield-miracle-promises-real-time-ai-video-editing-turning-any-clip-into-editable-layers/) (search snippet). "Vibe editing" for AI-automated motion graphics — [GamesBeat](https://gamesbeat.com/?p=316242) (search snippet)
- An older Luma review said Higgsfield had no built-in timeline editor. Editing Room has superseded that — [Luma](https://lumalabs.ai/news/higgsfield-review) (search snippet)
- Two searches for "FilmCraft" + Higgsfield returned nothing. Related programmes found: the Higgsfield Global Film Festival ($1M pool; entries Aug 10 to Sep 16, 2026; generation required inside a Cinema Studio project) and an earlier contest with $500K in prizes and 8,752 entries — [Festival rules](https://higgsfield.ai/contests/higgsfield-global-film-festival?tab=rules); [BroadwayWorld](https://www.broadwayworld.com/article/AI-Film-Contest-Data-Points-to-Where-the-Future-of-Cinema-Is-Taking-Shape-20260323) (search snippets)

### Inferences
- "FilmCraft" is probably the challenge's own name for a Higgsfield-like app, not a Higgsfield product. If the challenge stresses "edit video", the Editing Room flow is the model to copy: upload, auto shot-split, choose a segment on a lane, choose a tool, prompt or mask, generate, then A/B compare and export.
- For a 2-day build, shot detection can use ffmpeg scene detection (`select='gt(scene,0.3)'`). Each edit tool maps to a video-to-video model call on the trimmed segment, which is then spliced back.

### Gaps
- I could not load the /video-edit page body, and the models behind Change location, Relight and Move camera are not disclosed.

## Q5. What the main generation UI looks like

### Takeaway
It is a left-panel generator: inputs on the left (preset/motion gallery, image upload with optional end frame, prompt with Enhance, model, duration and resolution settings, a big Generate button showing the credit cost) and a results/history grid on the right. Generations save to "Assets" or "My videos". The top nav has a "Create" menu (Image, Video, and so on) plus Apps, Community, Arena and pricing.

### Cited Findings
- Hover "Create" at the top left and choose Video. Inputs live in the left configuration panel: a motion preset (highlighted, "Change" opens a preview gallery, "Mix" combines motions), image upload or "Generate it", optional end frame, a required prompt with an "Enhance" toggle, then model (paid users only), duration and seed, then a large Generate button at the bottom. Hovering a result shows a download icon (May 2025) — [Kapwing](https://www.kapwing.com/resources/how-to-use-higgsfield-ai-video-generator/)
- Generations save to "Assets", where you can review and create variants — [Higgsfield create page](https://higgsfield.ai/blog/AI-Video-Generator-How-to-Create-on-Higgsfield) (search snippet)
- The current create URL takes a model param, e.g. `/create/video?model=seedance_2_0`. Homepage video URLs carry `model`, `resolution`, `audioModel` and `voiceMode` params, which suggests those selectors exist — [search result](https://higgsfield.ai/create/video?model=seedance_2_0); [higgsfield.ai](https://higgsfield.ai)
- Homepage layout: a rotating promo strip with a countdown, feature tiles, an Arena head-to-head vote widget, horizontal feed rows (thumbnail, views, View/Recreate), community grids, then blog and "Create Inside Claude" sections — [higgsfield.ai](https://higgsfield.ai)
- In Cinema Studio, camera moves become "#tags" in the prompt, chosen from a library and stackable. Its tabs are Genre, Camera control and Tempo, and the Mr. Higgs assistant sits alongside — [Cinema Studio](https://higgsfield.ai/ai-cinematic-video-generator)
- Editing Room adds a timeline lane and track above the video, a left tool panel, a History panel and Split/Compare/Final preview modes — [Editing Room blog](https://higgsfield.ai/blog/higgsfield-editing-room)

### Inferences
- A minimal original-looking clone needs:
  1. a top nav with Create, Apps, Edit and Library, plus a credits pill
  2. a left panel: preset card (thumbnail plus looping preview), image drop zone, prompt with Enhance, a model/duration/aspect/resolution row, and Generate showing the cost
  3. a right grid: newest-first history with status skeletons while jobs run, hover actions (download, reuse settings/"Recreate", send to edit)
  4. an Edit page: upload, a shot strip, segment selection, a tool panel and before/after compare

### Gaps
- I found no 2026 screenshot-level walkthrough of the logged-in Create page. The right-side history feed is inferred from the "Assets" reference and the May 2025 tutorial, not confirmed for the current UI.
