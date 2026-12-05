"use client";

import { ListView, ListViewItem, Text } from "@react-spectrum/s2/ListView";
import { Skeleton } from "@react-spectrum/s2/Skeleton";
import { type Selection } from "@react-spectrum/s2/CardView";
import Cut from "@react-spectrum/s2/icons/Cut";
import MagicWand from "@react-spectrum/s2/icons/MagicWand";
import CloseCaptions from "@react-spectrum/s2/icons/CloseCaptions";
import AspectRatio from "@react-spectrum/s2/icons/AspectRatio";
import SpeedFast from "@react-spectrum/s2/icons/SpeedFast";
import { style } from "@react-spectrum/s2/style" with { type: "macro" };
import { timecode } from "@/lib/clips";
import { usd } from "@/lib/models";
import type { Step } from "@/lib/planner";

const ICON: Record<string, typeof Cut> = { caption: CloseCaptions, reframe: AspectRatio, speed: SpeedFast, ai_edit_segment: MagicWand };

// The plan as a checklist: a ticked row runs, an unticked row is skipped.
export function PlanList({ steps, kept, onKeptChange, isLoading, isLocked }: {
  steps: Step[];
  kept: Selection;
  onKeptChange: (keys: Selection) => void;
  isLoading?: boolean;
  isLocked?: boolean;
}) {
  if (isLoading) {
    return (
      <Skeleton isLoading>
        <ListView aria-label="Planning the edit" styles={style({ width: "full" })}>
          {[0, 1, 2].map((i) => (
            <ListViewItem key={i} id={i} textValue="Planning">
              <Text>Planning the edit steps</Text>
              <Text slot="description">00:00–00:15 · $0.00</Text>
            </ListViewItem>
          ))}
        </ListView>
      </Skeleton>
    );
  }

  return (
    <ListView
      aria-label="Edit checklist"
      selectionMode="multiple"
      selectedKeys={kept}
      onSelectionChange={onKeptChange}
      disabledKeys={isLocked ? steps.map((s) => s.id) : []}
      styles={style({ width: "full" })}
    >
      {steps.map((s) => {
        const Icon = ICON[s.tool] ?? Cut;
        return (
          <ListViewItem key={s.id} id={s.id} textValue={s.label}>
            <Icon />
            <Text>{s.label}</Text>
            <Text slot="description">
              {timecode(s.start)}–{timecode(s.end)} · {s.cost ? usd(s.cost) : "free"}
              {s.tool === "ai_edit_segment" ? " · open video model" : " · FilmCraft"}
            </Text>
          </ListViewItem>
        );
      })}
    </ListView>
  );
}
