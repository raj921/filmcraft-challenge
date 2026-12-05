"use client";

import { useRouter } from "next/navigation";
import { ActionButton } from "@react-spectrum/s2/ActionButton";
import { Text } from "@react-spectrum/s2/Text";
import Cut from "@react-spectrum/s2/icons/Cut";
import { Workspace, SectionHead } from "@/components/Panels";
import { GeneratePanel } from "@/components/create/GeneratePanel";
import { ClipGrid } from "@/components/ClipGrid";
import { useLibrary } from "@/lib/library";

export default function CreatePage() {
  const router = useRouter();
  const clips = useLibrary().filter((c) => c.source === "generated");
  return (
    <Workspace panel={<GeneratePanel />}>
      <SectionHead title="Clips" meta={`${clips.length} generated`}>
        <ActionButton onPress={() => router.push("/edit")}>
          <Cut />
          <Text>Edit a video</Text>
        </ActionButton>
      </SectionHead>
      <ClipGrid clips={clips} label="Generated clips" />
    </Workspace>
  );
}
