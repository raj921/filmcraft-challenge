"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CardView, AssetCard, CardPreview, Image, Content, Text, type Selection } from "@react-spectrum/s2/CardView";
import { ActionBar, ActionButton } from "@react-spectrum/s2/ActionBar";
import { IllustratedMessage, Heading, Content as MessageContent } from "@react-spectrum/s2/IllustratedMessage";
import { Button } from "@react-spectrum/s2/Button";
import { ProgressBar } from "@react-spectrum/s2/ProgressBar";
import Cut from "@react-spectrum/s2/icons/Cut";
import Download from "@react-spectrum/s2/icons/Download";
import Delete from "@react-spectrum/s2/icons/Delete";
import NoClips from "@react-spectrum/s2/illustrations/gradient/generic1/Image";
import { style } from "@react-spectrum/s2/style" with { type: "macro" };
import { timecode, type Clip } from "@/lib/clips";
import { library } from "@/lib/library";

// Every clip grid in the app: click a card to edit it; select several to act on them from the ActionBar.
export function ClipGrid({ clips, label }: { clips: Clip[]; label: string }) {
  const router = useRouter();
  const [selected, setSelected] = useState<Selection>(new Set());
  const ids = () => (selected === "all" ? new Set(clips.map((c) => c.id)) : new Set([...selected].map(String)));

  return (
    <CardView
      aria-label={label}
      layout="grid"
      size="M"
      selectionMode="multiple"
      selectedKeys={selected}
      onSelectionChange={setSelected}
      onAction={(key) => router.push(`/edit/${key}`)}
      styles={style({ width: "full", flexGrow: 1, minHeight: 480 })}
      renderEmptyState={() => (
        <IllustratedMessage>
          <NoClips />
          <Heading>No clips yet</Heading>
          <MessageContent>Generated, uploaded and edited clips appear here.</MessageContent>
          <Button variant="accent" onPress={() => router.push("/edit/sample-ad")}>Try the sample ad</Button>
        </IllustratedMessage>
      )}
      renderActionBar={() => (
        <ActionBar>
          <ActionButton onPress={() => router.push(`/edit/${[...ids()][0]}`)}>
            <Cut />
            <Text>Edit</Text>
          </ActionButton>
          <ActionButton onPress={() => ids().forEach((id) => window.open(library.get(id)?.src ?? library.get(id)?.poster))}>
            <Download />
            <Text>Download</Text>
          </ActionButton>
          <ActionButton
            onPress={() => {
              library.remove(ids());
              setSelected(new Set());
            }}
          >
            <Delete />
            <Text>Delete</Text>
          </ActionButton>
        </ActionBar>
      )}
    >
      {clips.map((clip) => (
        <AssetCard key={clip.id} id={clip.id} textValue={clip.title} isDisabled={clip.progress !== undefined}>
          <CardPreview>
            <Image src={clip.poster} alt="" />
          </CardPreview>
          <Content>
            <Text slot="title">{clip.title}</Text>
            <Text slot="description">
              {clip.progress !== undefined ? `Rendering · ${clip.progress}%` : `${clip.preset} · ${timecode(clip.seconds)}`}
            </Text>
            {clip.progress !== undefined && <ProgressBar aria-label="Render progress" value={clip.progress} size="S" />}
          </Content>
        </AssetCard>
      ))}
    </CardView>
  );
}
