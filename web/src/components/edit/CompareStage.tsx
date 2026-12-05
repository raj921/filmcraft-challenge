import { StatusLight } from "@react-spectrum/s2/StatusLight";
import { style } from "@react-spectrum/s2/style" with { type: "macro" };
import { timecode, type Clip } from "@/lib/clips";

const frame = style({
  position: "relative",
  aspectRatio: "16/9",
  width: "full",
  objectFit: "contain",
  borderRadius: "lg",
  backgroundColor: "gray-100",
  display: "block",
});

const dim = style({ aspectRatio: "16/9", width: "full", objectFit: "contain", borderRadius: "lg", backgroundColor: "gray-100", display: "block", opacity: 0.4 });

function Box({ label, seconds, children, status }: { label: string; seconds?: number; children: React.ReactNode; status?: React.ReactNode }) {
  return (
    <figure className={style({ display: "flex", flexDirection: "column", gap: 8, margin: 0, minWidth: 0 })}>
      {children}
      <figcaption className={style({ display: "flex", alignItems: "center", gap: 8, font: "ui" })}>
        <span className={style({ fontWeight: "bold" })}>{label}</span>
        {status}
        {seconds !== undefined && <span className={style({ marginStart: "auto", font: "code-sm", color: "neutral-subdued" })}>{timecode(seconds)}</span>}
      </figcaption>
    </figure>
  );
}

export function CompareStage({ clip, output, onOutputSeconds }: { clip: Clip; output?: string; onOutputSeconds?: (s: number) => void }) {
  return (
    <div className={style({ display: "grid", gridTemplateColumns: { default: "1fr", md: "1fr 1fr" }, gap: 24 })}>
      <Box label="Before" seconds={clip.seconds}>
        {clip.src ? (
          <video className={frame} src={clip.src} poster={clip.poster} controls muted playsInline preload="metadata" />
        ) : (
          <img src={clip.poster} alt={clip.title} className={frame} /> // eslint-disable-line @next/next/no-img-element -- poster frame, no optimisation
        )}
      </Box>
      <Box
        label="After"
        status={output ? <StatusLight variant="positive" size="S">Rendered by FilmCraft</StatusLight> : <StatusLight variant="neutral" size="S">Not run yet</StatusLight>}
      >
        {output ? (
          <video
            key={output}
            className={frame}
            src={output}
            controls
            playsInline
            preload="metadata"
            onLoadedMetadata={(e) => onOutputSeconds?.(Math.round(e.currentTarget.duration))}
          />
        ) : (
          <img src={clip.poster} alt="" className={dim} /> // eslint-disable-line @next/next/no-img-element -- poster frame, no optimisation
        )}
      </Box>
    </div>
  );
}
