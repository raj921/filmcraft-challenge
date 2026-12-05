"use client";

import { useState } from "react";
import { SegmentedControl, SegmentedControlItem } from "@react-spectrum/s2/SegmentedControl";
import { style } from "@react-spectrum/s2/style" with { type: "macro" };
import { SectionHead } from "@/components/Panels";
import { ClipGrid } from "@/components/ClipGrid";
import { useLibrary } from "@/lib/library";

const FILTERS = ["all", "generated", "edited", "uploaded"] as const;

export default function LibraryPage() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const clips = useLibrary().filter((c) => filter === "all" || c.source === filter);
  return (
    <div className={style({ display: "flex", flexDirection: "column", gap: 16, padding: 24 })}>
      <SectionHead title="Library" meta={`${clips.length} clips`}>
        <SegmentedControl aria-label="Filter clips" selectedKey={filter} onSelectionChange={(k) => setFilter(k as typeof filter)}>
          {FILTERS.map((f) => (
            <SegmentedControlItem key={f} id={f}>
              {f[0].toUpperCase() + f.slice(1)}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </SectionHead>
      <ClipGrid clips={clips} label="Library" />
    </div>
  );
}
