"use client";

import { use } from "react";
import { useRouter } from "next/navigation";
import { IllustratedMessage, Heading, Content } from "@react-spectrum/s2/IllustratedMessage";
import { Button } from "@react-spectrum/s2/Button";
import NotFound from "@react-spectrum/s2/illustrations/gradient/generic1/Image";
import { style } from "@react-spectrum/s2/style" with { type: "macro" };
import { EditWorkspace } from "@/components/edit/EditWorkspace";
import { useLibrary } from "@/lib/library";

export default function EditClipPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const clip = useLibrary().find((c) => c.id === id);
  if (clip) return <EditWorkspace key={clip.id} clip={clip} />;

  return (
    <div className={style({ display: "flex", justifyContent: "center", padding: 64 })}>
      <IllustratedMessage>
        <NotFound />
        <Heading>This clip isn’t in your library</Heading>
        <Content>It may have been deleted, or it was uploaded in another browser.</Content>
        <Button variant="accent" onPress={() => router.push("/edit")}>Choose a video</Button>
      </IllustratedMessage>
    </div>
  );
}
