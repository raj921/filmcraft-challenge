"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { PRESETS } from "@/lib/presets";
import { GENERATE_MODELS, usd } from "@/lib/models";

type Tab = {
  id: string;
  label: string;
  title: string;
  body: string;
  bullets: string[];
  video: string;
  poster: string;
  timeline?: boolean;
};

const TABS: Tab[] = [
  {
    id: "generate",
    label: "Generate",
    title: "Start from a sentence and a still",
    body: "Drop a start frame, write the shot in plain words, pick the move. The cost is on the button before anything runs — no surprise bills from a demo.",
    bullets: ["Camera moves are presets, not prompt luck", "Model, duration and price shown up front", "Every generation in this demo is labelled simulated"],
    video: "/stock/gimbal.mp4",
    poster: "/stock/gimbal.jpg",
  },
  {
    id: "camera",
    label: "Camera direction",
    title: "The move is part of the shot",
    body: "Dolly in, orbit, crane up, whip pan — the movement you pick is the movement you get, described in language a director would use on set.",
    bullets: ["Eight moves, each with a plain-language preview", "Mix a move with any model in the list", "Hover a preset in the studio to see its card state"],
    video: "/stock/city.mp4",
    poster: "/stock/city.jpg",
  },
  {
    id: "director",
    label: "AI Director",
    title: "Say the edit. Approve the plan first",
    body: "Describe the change in a sentence. An open model breaks it into steps with timecodes, you untick what you don’t want, and only then does anything run.",
    bullets: ["Plan checklist with ranges and cost before Run", "Steps the editor can’t run are dropped and labelled", "Real FilmCraft execution — trim, speed, reframe verified"],
    video: "/sample/ad.mp4",
    poster: "/sample/ad.jpg",
  },
  {
    id: "timeline",
    label: "Timeline",
    title: "Built shots, assembled in order",
    body: "Generated and uploaded clips land in one library. Pick the keepers, line them up, and hand the sequence to the Director for the next pass.",
    bullets: ["Library keeps generated, uploaded and edited versions", "Before/after compare before you keep a cut", "Edited versions stack as v2, v3 — nothing is overwritten"],
    video: "/stock/hero-beach.mp4",
    poster: "/stock/hero-beach.jpg",
    timeline: true,
  },
];

const WORKFLOW = [
  { n: "01", title: "Prompt", body: "Describe the shot, or drop in a reference frame to start from." },
  { n: "02", title: "Generate", body: "Choose a camera move, model and duration. See the price first." },
  { n: "03", title: "Direct", body: "Say the edit in words. Review the plan, then run it for real." },
  { n: "04", title: "Export", body: "Compare before and after, keep the version, ship the cut." },
];

const MODEL_NOTES: Record<string, string> = {
  "fal-ai/wan/v2.6/image-to-video": "General-purpose image-to-video with true-to-prompt camera behaviour.",
  "fal-ai/ltx-2/image-to-video": "Fast drafts while you’re blocking out a sequence.",
  "fal-ai/kling-video/v3/image-to-video": "The heavier option for hero shots that need to hold detail.",
};

export function Landing() {
  const [tab, setTab] = useState<Tab>(TABS[0]);
  const [cam, setCam] = useState(0);
  const preset = PRESETS[cam];

  return (
    <div className="fp-root">
      <header className="fp-nav">
        <Link className="fp-logo" href="/" aria-label="FramePilot home">
          Frame<em>Pilot</em>
        </Link>
        <nav className="fp-nav-links" aria-label="Landing">
          <a href="#product">Product</a>
          <a href="#workflow">Workflow</a>
          <a href="#examples">Examples</a>
        </nav>
        <div className="fp-nav-cta">
          <Link className="fp-signin" href="/app">Sign in</Link>
          <Link className="fp-btn fp-btn-primary fp-btn-sm" href="/create">Start creating</Link>
        </div>
      </header>

      <main>
        <section className="fp-hero" aria-labelledby="hero-heading">
          <p className="fp-eyebrow">AI video studio · Demo build</p>
          <h1 className="fp-h1" id="hero-heading">
            Write the shot.
            <br />
            Direct the film.
          </h1>
          <p className="fp-hero-sub">
            FramePilot turns a sentence into a finished sequence: generate shots with real camera moves, then tell the
            Director what to change — and review the plan before a single frame is cut.
          </p>
          <div className="fp-hero-ctas">
            <Link className="fp-btn fp-btn-primary" href="/create">Start creating</Link>
            <Link className="fp-btn fp-btn-ghost" href="/edit/sample-ad">Watch the demo</Link>
          </div>
          <p className="fp-hero-note">Generation in the studio is labelled simulated · Editing runs on the real FilmCraft engine</p>

          <div className="fp-hero-card">
            <span className="fp-demo-pill">DEMO MODE</span>
            <video src="/stock/hero-beach.mp4" poster="/stock/hero-beach.jpg" autoPlay muted loop playsInline preload="metadata" aria-label="Golden-hour beach footage used as the demo hero" />
            <aside className="fp-plan-card" aria-label="Example Director plan">
              <h3>AI DIRECTOR — PLAN</h3>
              <p>“Cut the dead air, make it 15 seconds, add captions.”</p>
              <div className="fp-plan-row"><span>Keep the first 15 s</span><span className="fp-ok">0:00–0:15 · ready</span></div>
              <div className="fp-plan-row"><span>Speed · 2×</span><span>0:00–0:10</span></div>
              <div className="fp-plan-row"><span>Reframe · 9:16</span><span>whole clip</span></div>
            </aside>
          </div>
        </section>

        <section className="fp-section" id="workflow" aria-labelledby="workflow-heading">
          <h2 className="fp-h2" id="workflow-heading">Prompt to export, one room</h2>
          <p className="fp-lede">No handoff files, no second app. The shot you generate is the shot you direct.</p>
          <div className="fp-steps">
            {WORKFLOW.map((s) => (
              <div className="fp-step" key={s.n}>
                <b>{s.n}</b>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="fp-section" id="product" aria-labelledby="product-heading">
          <h2 className="fp-h2" id="product-heading">Four jobs, one workspace</h2>
          <p className="fp-lede">Pick a job. The preview follows.</p>
          <div className="fp-tabs" role="tablist" aria-label="Product features">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab.id === t.id}
                className="fp-tabbtn"
                onClick={() => setTab(t)}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="fp-tabpanel" role="tabpanel" aria-label={tab.label}>
            <div className="fp-tabmedia">
              <video key={tab.id} src={tab.video} poster={tab.poster} autoPlay muted loop playsInline preload="metadata" aria-label={`${tab.title} preview`} />
              {tab.timeline && (
                <div className="fp-timeline-mock" aria-hidden="true">
                  <span className="fp-tl-label">TIMELINE — V1 · A1 · TITLES</span>
                  <div className="fp-tl-track"><i style={{ width: "34%" }} /><i style={{ width: "22%" }} /><i style={{ width: "38%" }} /></div>
                </div>
              )}
            </div>
            <div className="fp-tabcopy">
              <h3>{tab.title}</h3>
              <p>{tab.body}</p>
              <ul>{tab.bullets.map((b) => <li key={b}>{b}</li>)}</ul>
              <Link className="fp-btn fp-btn-primary fp-btn-sm" href={tab.id === "director" ? "/edit/sample-ad" : "/create"}>
                {tab.id === "director" ? "Try the Director" : "Open the studio"}
              </Link>
            </div>
          </div>
        </section>

        <section className="fp-section" id="examples" aria-labelledby="examples-heading">
          <h2 className="fp-h2" id="examples-heading">Camera language, built in</h2>
          <p className="fp-lede">Eight moves. Say the move out loud and the shot already knows how to travel.</p>
          <figure className="fp-cam-preview">
            <Image src={`/media/j${cam}.jpg`} alt={`${preset.label} preset still`} width={1280} height={720} />
            <figcaption>
              <b>{preset.label}</b>
              <span>{preset.hint}</span>
            </figcaption>
          </figure>
          <div className="fp-cam-grid" role="group" aria-label="Camera movement presets">
            {PRESETS.map((p, i) => (
              <button key={p.id} type="button" className="fp-cam-card" aria-pressed={cam === i} onClick={() => setCam(i)}>
                <b>{p.label}</b>
                <span>{p.hint}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="fp-section" aria-labelledby="director-heading">
          <div className="fp-split">
            <div>
              <h2 className="fp-h2" id="director-heading">Edit with words. Approve the plan first.</h2>
              <p className="fp-quote">“Cut the dead air, make it <em>15 seconds</em>, add captions.”</p>
              <p className="fp-lede">
                That sentence becomes a checklist — timecodes, cost, and which engine runs each step. Unticking a step
                skips it. Nothing is a black box, and the plan tells you when this editor build can’t run something.
              </p>
              <Link className="fp-btn fp-btn-ghost" href="/edit/sample-ad">Try it on the sample ad</Link>
            </div>
            <div className="fp-tabmedia">
              <video src="/sample/ad.mp4" poster="/sample/ad.jpg" autoPlay muted loop playsInline preload="metadata" aria-label="Sample ad footage edited in the demo" />
              <div className="fp-plan-card">
                <h3>EXAMPLE PLAN</h3>
                <p>Runs on the real FilmCraft CLI in the studio.</p>
                <div className="fp-plan-row"><span>Keep the first 15 s</span><span className="fp-ok">0:00–0:15</span></div>
                <div className="fp-plan-row"><span>Captions</span><span>not in this build</span></div>
              </div>
            </div>
          </div>
        </section>

        <section className="fp-section" aria-labelledby="models-heading">
          <h2 className="fp-h2" id="models-heading">Models you can name</h2>
          <p className="fp-lede">Every model in the studio list, with its working price. No benchmark theatre.</p>
          <div className="fp-model-grid">
            {GENERATE_MODELS.map((m) => (
              <article className="fp-model-card" key={m.id}>
                <h3>{m.label}</h3>
                <span className="fp-mono">{m.id}</span>
                <p>{MODEL_NOTES[m.id] ?? "Available in the studio model picker."}</p>
                <span className="fp-model-price">from {usd(m.perSecond)} / second · demo pricing</span>
              </article>
            ))}
          </div>
        </section>

        <section className="fp-section" aria-labelledby="cta-heading">
          <div className="fp-cta">
            <h2 className="fp-h2" id="cta-heading">Your first shot is one sentence away.</h2>
            <p className="fp-hero-sub" style={{ marginLeft: "auto", marginRight: "auto" }}>
              Open the studio, pick a move, and try the sample ad in the Director.
            </p>
            <Link className="fp-btn fp-btn-primary" href="/create">Start creating</Link>
          </div>
        </section>
      </main>

      <footer className="fp-footer">
        <span className="fp-logo">Frame<em>Pilot</em></span>
        <Link href="/app">Dashboard</Link>
        <Link href="/create">Studio</Link>
        <Link href="/edit/sample-ad">Director demo</Link>
        <Link href="/library">Library</Link>
        <a href="https://github.com/raj921/filmcraft-challenge" target="_blank" rel="noreferrer">GitHub</a>
        <span>Demo build · Stock footage via Coverr (free licence) · Editing by FilmCraft (MIT/Apache-2.0)</span>
      </footer>
    </div>
  );
}
