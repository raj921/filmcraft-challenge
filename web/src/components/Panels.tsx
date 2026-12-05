import type { ReactNode } from "react";
import { style } from "@react-spectrum/s2/style" with { type: "macro" };

// The one page layout: a fixed control panel on the left, the work area on the right.
export function Workspace({ panel, children }: { panel: ReactNode; children: ReactNode }) {
  return (
    <div
      className={style({
        display: "grid",
        gridTemplateColumns: { default: "1fr", lg: "360px 1fr" },
        minHeight: "[calc(100vh - 64px)]",
      })}
    >
      <aside
        className={style({
          display: "flex",
          flexDirection: "column",
          gap: 24,
          padding: 24,
          backgroundColor: "layer-1",
          borderEndWidth: 1,
          borderStyle: "solid",
          borderColor: "gray-200",
        })}
      >
        {panel}
      </aside>
      <section className={style({ display: "flex", flexDirection: "column", gap: 16, padding: 24, minWidth: 0 })}>
        {children}
      </section>
    </div>
  );
}

export function SectionHead({ title, meta, children }: { title: string; meta?: ReactNode; children?: ReactNode }) {
  return (
    <div className={style({ display: "flex", alignItems: "center", gap: 8, minHeight: 32 })}>
      <h2 className={style({ font: "heading-sm", margin: 0, whiteSpace: "nowrap" })}>{title}</h2>
      {meta && <span className={style({ font: "detail-sm", color: "neutral-subdued", truncate: true })}>{meta}</span>}
      <div className={style({ marginStart: "auto", display: "flex", gap: 8 })}>{children}</div>
    </div>
  );
}
