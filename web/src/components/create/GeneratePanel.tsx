"use client";

import { useState } from "react";
import { ClientTextArea as TextArea } from "@/components/ClientTextArea";
import { Picker, PickerItem } from "@react-spectrum/s2/Picker";
import { SegmentedControl, SegmentedControlItem } from "@react-spectrum/s2/SegmentedControl";
import { Button } from "@react-spectrum/s2/Button";
import { Text } from "@react-spectrum/s2/Text";
import MagicWand from "@react-spectrum/s2/icons/MagicWand";
import { style } from "@react-spectrum/s2/style" with { type: "macro" };
import { GENERATE_MODELS, usd } from "@/lib/models";
import { PRESETS } from "@/lib/presets";
import { library } from "@/lib/library";
import { PresetPicker } from "./PresetPicker";
import { StartFrame } from "./StartFrame";

const POSTERS = ["/media/j0.jpg", "/media/j2.jpg", "/media/j4.jpg", "/media/j6.jpg"];

export function GeneratePanel() {
  const [preset, setPreset] = useState(PRESETS[0].id);
  const [frame, setFrame] = useState<string>();
  const [prompt, setPrompt] = useState("Golden hour close-up of a glass serum bottle on warm travertine stone");
  const [modelId, setModelId] = useState(GENERATE_MODELS[0].id);
  const [seconds, setSeconds] = useState(5);
  const model = GENERATE_MODELS.find((m) => m.id === modelId) ?? GENERATE_MODELS[0];
  const cost = model.perSecond * seconds;

  // ponytail: simulated render, ceiling: generated cards are poster-only until fal is wired; add a generate route when FAL_KEY exists.
  const generate = () => {
    const id = `g${Date.now()}`;
    const label = PRESETS.find((p) => p.id === preset)!.label;
    library.add({ id, title: prompt.split(" ").slice(0, 6).join(" "), poster: frame ?? POSTERS[Date.now() % POSTERS.length], seconds, preset: label, source: "generated", progress: 0 });
    let p = 0;
    const tick = setInterval(() => {
      p = Math.min(100, p + 12);
      library.update(id, { progress: p === 100 ? undefined : p });
      if (p === 100) clearInterval(tick);
    }, 600);
  };

  return (
    <>
      <PresetPicker value={preset} onChange={setPreset} />
      <StartFrame url={frame} onChange={setFrame} />
      <TextArea label="Prompt" value={prompt} onChange={setPrompt} styles={style({ width: "full" })} />
      <div className={style({ display: "flex", gap: 16, alignItems: "end" })}>
        <Picker label="Model" value={modelId} onChange={(k) => setModelId(String(k))} styles={style({ flexGrow: 1 })}>
          {GENERATE_MODELS.map((m) => (
            <PickerItem key={m.id} id={m.id}>{m.label}</PickerItem>
          ))}
        </Picker>
        <SegmentedControl aria-label="Duration" selectedKey={String(seconds)} onSelectionChange={(k) => setSeconds(Number(k))}>
          <SegmentedControlItem id="5">5 s</SegmentedControlItem>
          <SegmentedControlItem id="10">10 s</SegmentedControlItem>
        </SegmentedControl>
      </div>
      <Button variant="accent" size="L" isDisabled={!prompt.trim()} onPress={generate} styles={style({ width: "full" })}>
        <MagicWand />
        <Text>Generate · {usd(cost)}</Text>
      </Button>
    </>
  );
}
