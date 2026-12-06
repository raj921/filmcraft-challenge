"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";

type Project = { id: string; title: string; poster: string; meta: string; href: string };

const SEEDS: Project[] = [
  { id: "sample", title: "Late-night café ad", poster: "/sample/ad.jpg", meta: "16:9 · EDITED 2H AGO · DEMO", href: "/edit/sample-ad" },
  { id: "reveal", title: "Amber studio reveal", poster: "/media/j4.jpg", meta: "9:16 · GENERATED YESTERDAY · DEMO", href: "/create" },
  { id: "coast", title: "Coastal launch film", poster: "/media/j1.jpg", meta: "16:9 · GENERATED TUE · DEMO", href: "/create" },
];
const POSTERS = ["/media/j0.jpg", "/media/j3.jpg", "/media/j5.jpg", "/media/j8.jpg"];

export default function DashboardPage() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>(SEEDS);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const create = () => {
    const n = projects.length - SEEDS.length + 1;
    const p: Project = {
      id: `p${Date.now()}`,
      title: `Untitled shot ${n}`,
      poster: POSTERS[(n - 1) % POSTERS.length],
      meta: "16:9 · JUST NOW · DEMO",
      href: "/create",
    };
    setProjects([p, ...projects]);
    router.push("/create");
  };

  const saveRename = (id: string) => {
    const title = draft.trim();
    if (title) setProjects(projects.map((p) => (p.id === id ? { ...p, title } : p)));
    setRenaming(null);
  };

  return (
    <div className="fp-root">
      <div className="fp-dash">
        <p className="fp-eyebrow">FramePilot · Dashboard</p>
        <div className="fp-dash-head">
          <div>
            <h1>Your projects</h1>
            <p className="fp-mono" style={{ color: "var(--fp-mute)", fontSize: 12, margin: "10px 0 0" }}>
              DEMO WORKSPACE — SAMPLE PROJECTS, LOCAL STATE ONLY
            </p>
          </div>
          <button type="button" className="fp-btn fp-btn-primary" onClick={create}>Create project</button>
        </div>

        {projects.length === 0 ? (
          <div className="fp-model-card" style={{ textAlign: "center", padding: "56px 24px" }}>
            <h3 style={{ fontFamily: "var(--font-serif), Georgia, serif", fontSize: 28, fontWeight: 400 }}>No projects yet</h3>
            <p style={{ color: "var(--fp-sub)" }}>Create your first project and generate a shot.</p>
            <button type="button" className="fp-btn fp-btn-primary" onClick={create}>Create project</button>
          </div>
        ) : (
          <div className="fp-proj-grid">
            {projects.map((p) => (
              <article className="fp-proj-card" key={p.id}>
                <Image src={p.poster} alt="" width={640} height={360} />
                <div className="fp-proj-body">
                  {renaming === p.id ? (
                    <input
                      className="fp-rename-input"
                      aria-label="Project title"
                      value={draft}
                      autoFocus
                      onChange={(e) => setDraft(e.target.value)}
                      onBlur={() => saveRename(p.id)}
                      onKeyDown={(e) => e.key === "Enter" && saveRename(p.id)}
                    />
                  ) : (
                    <h3>{p.title}</h3>
                  )}
                  <p className="fp-proj-meta">{p.meta}</p>
                  <div className="fp-proj-actions">
                    <Link className="fp-btn fp-btn-primary fp-btn-sm" href={p.href} aria-label={`Open ${p.title}`}>Open</Link>
                    <button
                      type="button"
                      className="fp-btn fp-btn-ghost fp-btn-sm"
                      aria-label={`Rename ${p.title}`}
                      onClick={() => { setRenaming(p.id); setDraft(p.title); }}
                    >
                      Rename
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
