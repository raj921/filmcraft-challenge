"use client";

import { ToggleButton } from "@react-spectrum/s2/ToggleButton";
import { Text } from "@react-spectrum/s2/Text";
import { style } from "@react-spectrum/s2/style" with { type: "macro" };
import Video from "@react-spectrum/s2/icons/Video";
import CameraProperties from "@react-spectrum/s2/icons/CameraProperties";
import RotateCW from "@react-spectrum/s2/icons/RotateCW";
import SpeedFast from "@react-spectrum/s2/icons/SpeedFast";
import Camera from "@react-spectrum/s2/icons/Camera";
import Pause from "@react-spectrum/s2/icons/Pause";
import ThreeD from "@react-spectrum/s2/icons/3D";
import TransformGeneric from "@react-spectrum/s2/icons/TransformGeneric";
import { PRESETS } from "@/lib/presets";
import { SectionHead } from "../Panels";

const ICONS: Record<string, typeof Video> = {
  "dolly-in": Video,
  "crane-up": CameraProperties,
  orbit: RotateCW,
  "whip-pan": SpeedFast,
  handheld: Camera,
  "bullet-time": Pause,
  fpv: ThreeD,
  snorricam: TransformGeneric,
};

// Two-column grid of pressed-state buttons; exactly one preset is always on.
export function PresetPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const current = PRESETS.find((p) => p.id === value);
  return (
    <div className={style({ display: "flex", flexDirection: "column", gap: 8 })}>
      <SectionHead title="Camera motion" meta={current?.hint} />
      <div role="group" aria-label="Camera motion" className={style({ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 })}>
        {PRESETS.map((p) => {
          const Icon = ICONS[p.id];
          return (
            <ToggleButton
              key={p.id}
              isSelected={p.id === value}
              onChange={() => onChange(p.id)}
              isEmphasized
              styles={style({ width: "full", justifySelf: "stretch" })}
            >
              <Icon />
              <Text>{p.label}</Text>
            </ToggleButton>
          );
        })}
      </div>
    </div>
  );
}
