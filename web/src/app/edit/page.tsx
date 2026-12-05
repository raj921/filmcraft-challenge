"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DropZone, IllustratedMessage, Heading, Content } from "@react-spectrum/s2/DropZone";
import { ButtonGroup } from "@react-spectrum/s2/ButtonGroup";
import { Button } from "@react-spectrum/s2/Button";
import { FileTrigger } from "@react-spectrum/s2/FileTrigger";
import CloudUpload from "@react-spectrum/s2/illustrations/gradient/generic1/CloudUpload";
import { style } from "@react-spectrum/s2/style" with { type: "macro" };
import { InlineAlert, Heading as AlertHeading, Content as AlertContent } from "@react-spectrum/s2/InlineAlert";
import { library } from "@/lib/library";
import { uploadVideo, workerUrl } from "@/lib/worker";

const MAX_SECONDS = 60;
const VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm"];

// Reads duration and a poster frame in the browser so the editor opens without a round trip.
async function probe(file: File) {
  const url = URL.createObjectURL(file);
  const video = Object.assign(document.createElement("video"), { src: url, muted: true, preload: "auto" });
  await new Promise((r) => video.addEventListener("loadeddata", r, { once: true }));
  const canvas = Object.assign(document.createElement("canvas"), { width: 640, height: 360 });
  canvas.getContext("2d")?.drawImage(video, 0, 0, 640, 360);
  return { url, seconds: Math.round(video.duration), poster: canvas.toDataURL("image/jpeg", 0.7) };
}

export default function EditIndexPage() {
  const router = useRouter();
  const [error, setError] = useState("");

  const open = async (file?: File | null) => {
    if (!file?.type.startsWith("video/")) return;
    setError("");
    const { url, seconds, poster } = await probe(file);
    if (seconds > MAX_SECONDS) {
      URL.revokeObjectURL(url);
      return setError(`Clips up to ${MAX_SECONDS} s for now. This one is ${seconds} s.`);
    }
    const id = `u${Date.now()}`;
    let src = url;
    let media: string | undefined;
    try {
      // Upload now, not on Run: an object URL in localStorage is dead after a reload.
      const up = await uploadVideo(file);
      src = workerUrl(up.url);
      media = up.id;
      URL.revokeObjectURL(url);
    } catch {
      // Worker offline: keep the session-only object URL; EditWorkspace uploads again on Run.
    }
    library.add({ id, title: file.name.replace(/\.[^.]+$/, ""), src, media, poster, seconds, preset: "Upload", source: "uploaded" });
    router.push(`/edit/${id}`);
  };

  return (
    <div className={style({ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, padding: 64 })}>
      {error && (
        <div className={style({ width: "full", maxWidth: 640 })}>
          <InlineAlert variant="negative">
            <AlertHeading>That clip is too long</AlertHeading>
            <AlertContent>{error}</AlertContent>
          </InlineAlert>
        </div>
      )}
      <DropZone
        aria-label="Video to edit"
        styles={style({ width: "full", maxWidth: 640, height: 360 })}
        getDropOperation={(types) => (VIDEO_TYPES.some((t) => types.has(t)) ? "copy" : "cancel")}
        onDrop={async (e) => {
          const item = e.items.find((i) => i.kind === "file" && i.type.startsWith("video/"));
          if (item?.kind === "file") open(await item.getFile());
        }}
      >
        <IllustratedMessage>
          <CloudUpload />
          <Heading>Edit a video by describing it</Heading>
          <Content>Drop a clip up to 60 seconds. You’ll say what to change, review the plan, then run it.</Content>
          <ButtonGroup>
            <FileTrigger acceptedFileTypes={VIDEO_TYPES} onSelect={(f) => open(f?.[0])}>
              <Button variant="secondary">Upload video</Button>
            </FileTrigger>
            <Button variant="accent" onPress={() => router.push("/edit/sample-ad")}>Try the sample ad</Button>
          </ButtonGroup>
        </IllustratedMessage>
      </DropZone>
    </div>
  );
}
