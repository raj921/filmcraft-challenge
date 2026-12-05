# Conviction Labs and YC Paxel (researched 2026-12-05)

## What does Conviction Labs build? (product, stage, founders incl. Nikunj, funding, YC batch, stack, Higgsfield-clone challenge)

### Takeaway
Conviction Labs (legal name Conviction Intelligence, Inc.) builds agents, evals, benchmarks and post-trained models for performance-marketing teams, under the tagline "Making marketing verifiable." It is very early: its site says it is not hiring yet. Its site lists no founders, funding or YC batch, and no public source ties a Nikunj to it.

### Cited Findings
- Legal name Conviction Intelligence, Inc. Tagline "Making marketing verifiable." Builds agents, evals, benchmarks and custom post-trained models for performance marketing teams. — [convictionlabs.ai](https://convictionlabs.ai)
- Product **Wallfacer** (agent): see which ads competitors run on Meta and ask about ad and store performance from Claude, ChatGPT or Grok. — [convictionlabs.ai](https://convictionlabs.ai)
- Research model **AttentionGrab 1**: post-trained from Inkling 2 Mini on the Trajectory platform with Brier-score RLCD. It predicts which 0–3 s video opening gets the higher 3-second hook rate on Instagram Reels. The site claims 87.0% decision-mode accuracy on 483 held-out pairs, 80.3% zero-shot reason-first, and a 7.6-point lead over Claude Opus 5.5 on reason-first. Available through a web playground and an MCP endpoint. — [convictionlabs.ai](https://convictionlabs.ai)
- Listed supporters (programme credits, not equity rounds): NVIDIA Inception, Google for Startups, ElevenLabs Grants, OpenRouter, Exa. — [convictionlabs.ai](https://convictionlabs.ai)
- Hiring: "We are not hiring yet." The site collects emails and portfolio links for future roles. It welcomes partnerships with marketers, AI labs and data partners. — [convictionlabs.ai](https://convictionlabs.ai)
- The site names no founders or team, no funding round, no YC batch, and has no mention of a Higgsfield clone or Paxel. — [convictionlabs.ai](https://convictionlabs.ai)
- Not the same company: **Conviction** (YC S25) is an AI trading-agent startup at convictiontrade.ai, founded by Aria Vikram (CEO) and Tony Yamin (CTO). — [YC directory: Conviction](https://www.ycombinator.com/companies/conviction)
- Not the same: **Conviction** the VC firm, founded by Sarah Guo in 2022. — [Fortune](https://fortune.com/2025/04/14/conviction-ai-venture-sarah-guo-greylock-investor)

### Inferences
- Pre-seed or bootstrapped stage. Credit programmes (NVIDIA Inception, Google for Startups, ElevenLabs Grants) are typical of very early companies. With no YC directory entry under this name, it is probably not a YC company. The Paxel request is likely an applicant-screening signal, not a sign of YC affiliation.
- A "Higgsfield clone" challenge fits the product: Higgsfield is an AI video-generation studio, and Conviction Labs works on short-form video ad hooks. So the challenge likely tests building video-generation and ad-creative tooling. This is inference only.
- Known stack signals: LLM post-training (RL on the Trajectory platform), MCP endpoints, integrations with Claude, ChatGPT and Grok, OpenRouter, Exa search and ElevenLabs. Nothing beyond that is public.

### Gaps
- **Nikunj:** found no public source linking anyone named Nikunj to Conviction Labs or Conviction Intelligence, Inc. Searches returned only unrelated people with that name, such as Nikunj Malpani of NeoDocs, YC S21. LinkedIn and X were not searched in a signed-in session. Check the person's LinkedIn directly.
- Funding amount, investors, founding date, location and team size: not found.
- YC batch: none found. The YC directory "Conviction" entry is a different company.
- Public posts about the "Higgsfield clone" challenge: none found in search ([search attempt results](https://quinn.live/clone/vs/higgsfield/) were unrelated).

## What is paxel.ycombinator.com, and what "report" does it produce?

### Takeaway
Paxel is a free YC experiment from 2026. You sign in, run an upload script over the folders that hold your AI coding sessions (Claude Code, Codex CLI, Cursor), and about 15–30 minutes later you get an emailed web "builder profile". The profile scores five dimensions and adds archetypes, decision patterns and a "growth edge". YC uses it as an optional signal for Startup School and the founder profile. The official page does not describe a share link or export format.

### Cited Findings
- What it is: a free YC experiment that "reads your Claude, Codex, and Cursor sessions, so you can discover things about how you build." — [paxel.ycombinator.com](https://paxel.ycombinator.com)
- Steps: (1) sign in with email or a YC account; (2) have Docker installed and running, because the analysis runs locally in a container; (3) run the upload command in a terminal, from a parent folder to cover all repos or inside one repo for a single project; (4) wait for an email. — [paxel.ycombinator.com](https://paxel.ycombinator.com)
- Time: "In about 15 to 30 minutes you get your profile back." Free. — [paxel.ycombinator.com](https://paxel.ycombinator.com)
- Contents: a builder profile scored on **steering, execution, engineering, product instinct, planning**. It adds named archetypes (for example Architect, Quality Guardian, Velocity Machine, Night Owl), decision patterns taken from real agent exchanges, and a "growth edge" of specific things to try. Example findings: preferred model, plan-mode use, number of parallel agents, prompt length, commit timing. Each upload makes a report, and the profile combines all of them. Comparison with other builders is planned. — [paxel.ycombinator.com](https://paxel.ycombinator.com)
- Privacy (official): the working tree and `.env` files are not uploaded. During analysis, transcript excerpts go to Claude or GPT through a proxy. Afterwards a payload of scores, narratives, redacted decisions and session metadata goes to YC. — [paxel.ycombinator.com](https://paxel.ycombinator.com)
- The install is a one-line `curl | bash` script with browser-based device auth. Its header says "only aggregate metrics + metadata (paths, commit numstat, session events) are uploaded." The privacy policy, as quoted in the thread, says raw conversations, full prompts and full tool outputs stay on the machine, but uploads may include file paths and contributor names and emails. — [HN thread (mirror)](https://hn.nuxt.dev/item/49039448)
- Users report the scoring penalizes read-only exploration and sessions that end without a "decision or next action". A YC staffer (tomhow) called it a "fun" tool like Spotify Wrapped. Another user said it is an optional part of the YC founder profile. — [HN thread (mirror)](https://hn.nuxt.dev/item/49039448)
- In July 2026 a developer, Obaid, found a flaw in Paxel's scoring and rankings. Jared Friedman fixed it and invited him to Startup School. — [RuntimeWire](https://runtimewire.com/article/obaid-hacks-yc-s-paxel-founder-rankings-gets-startup-school-invite); [HN mirror](https://hn.nuxt.dev/item/49039448)
- Search snippets cite a YC FAQ line saying a Paxel token "boosts your chances of getting into Startup School 2026". — [RuntimeWire (snippet; full article paywalled)](https://runtimewire.com/article/yc-s-paxel-turns-ai-coding-sessions-into-a-startup-school-signal)
- Terms: you grant Paxel a "worldwide, non-exclusive, royalty-free license to use, process, analyze, and store your Inputs." Inputs may go to third-party providers. Reports are not guaranteed to be kept, so save your own copy. Liability is capped at $100. The terms say nothing about sharing reports with third parties. — [Paxel Terms](https://paxel.ycombinator.com/terms)
- Third-party claim (low confidence): each report yields a shareable token (sample `pxl_arch_2x9k3m5p7q`) to paste into a YC application. The output is a terminal summary plus an HTML report with charts, and there is an offline mode. The article shows a `docker run ycombinator/paxel` command. — [explainx.ai](https://explainx.ai/blog/y-combinator-paxel-ai-coding-habits-profiler-builder-reports-2026). Partly contradicted: HN users describe a `curl | bash` installer ([HN mirror](https://hn.nuxt.dev/item/49039448)), and the official page describes an "upload command" and does not mention tokens ([paxel.ycombinator.com](https://paxel.ycombinator.com)).

### Inferences
- Likely ways to "send" a Paxel report to an employer: a screenshot or PDF print of the emailed web profile, a profile link if the signed-in page offers one, or a token. Check the signed-in profile page to see which exists. Not confirmed from public sources.
- Run it only from a folder whose repos you are comfortable sharing as metadata (file paths, commit stats, contributor emails). Do not run it from your home directory.
- The five dimensions reward planning, plan mode, closing sessions with a decision, and tracked outcomes. Write sessions that way honestly rather than gaming the scores.

### Gaps
- Official sharing mechanism (public URL, token or PDF): not documented on public pages. The `/faq` URL returned 404.
- Full privacy policy text: not fetched directly. Only excerpts quoted on HN.
- Exact launch date: probably around June 2026, based on the HN and RuntimeWire coverage, but not confirmed from a YC primary post.
