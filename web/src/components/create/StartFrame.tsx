"use client";

import { DropZone, IllustratedMessage, Heading, Content } from "@react-spectrum/s2/DropZone";
import { ButtonGroup, Button } from "@react-spectrum/s2/ButtonGroup";
import { FileTrigger } from "@react-spectrum/s2/FileTrigger";
import ImageIllustration from "@react-spectrum/s2/illustrations/gradient/generic1/Image";
import { style } from "@react-spectrum/s2/style" with { type: "macro" };

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

// The start frame stays in the browser as an object URL until Generate uploads it.
export function StartFrame({ url, onChange }: { url?: string; onChange: (url: string) => void }) {
  const take = (file: File | null | undefined) => {
    if (!file || !IMAGE_TYPES.includes(file.type)) return;
    onChange(URL.createObjectURL(file));
  };

  return (
    <DropZone
      aria-label="Start frame"
      isFilled={!!url}
      replaceMessage="Drop image to replace"
      styles={style({ width: "full", height: 200 })}
      getDropOperation={(types) => (IMAGE_TYPES.some((t) => types.has(t)) ? "copy" : "cancel")}
      onDrop={async (e) => {
        const item = e.items.find((i) => i.kind === "file" && IMAGE_TYPES.includes(i.type));
        if (item?.kind === "file") take(await item.getFile());
      }}
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- object URL preview, no optimisation possible
        <img src={url} alt="Start frame" className={style({ width: "full", height: "full", objectFit: "cover", borderRadius: "lg" })} />
      ) : (
        <IllustratedMessage size="S">
          <ImageIllustration />
          <Heading>Start frame</Heading>
          <Content>Drop an image, or</Content>
          <ButtonGroup>
            <FileTrigger acceptedFileTypes={IMAGE_TYPES} onSelect={(files) => take(files?.[0])}>
              <Button variant="secondary" size="S">Browse</Button>
            </FileTrigger>
          </ButtonGroup>
        </IllustratedMessage>
      )}
    </DropZone>
  );
}
