"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ClientTextArea as TextArea } from "@/components/ClientTextArea";
import { Button } from "@react-spectrum/s2/Button";
import { ButtonGroup } from "@react-spectrum/s2/ButtonGroup";
import { ActionButton } from "@react-spectrum/s2/ActionButton";
import { ProgressBar } from "@react-spectrum/s2/ProgressBar";
import { Badge } from "@react-spectrum/s2/Badge";
import { InlineAlert, Heading, Content } from "@react-spectrum/s2/InlineAlert";
import { type Selection } from "@react-spectrum/s2/CardView";
import { Text } from "@react-spectrum/s2/Text";
import ChevronLeft from "@react-spectrum/s2/icons/ChevronLeft";
import { style } from "@react-spectrum/s2/style" with { type: "macro" };
import { Workspace, SectionHead } from "../Panels";
import { PlanList } from "./PlanList";
import { CompareStage } from "./CompareStage";
import { usd } from "@/lib/models";
import { totalCost, type Step } from "@/lib/planner";
import { library } from "@/lib/library";
import { planEdit, plannerLabel, startJob, uploadVideo, watchJob, workerUrl, type Plan } from "@/lib/worker";
import type { Clip } from "@/lib/clips";

type Phase = "idle" | "planning" | "ready" | "running" | "done";

// Uploads the clip once; the worker stores it by content hash, so a repeat upload costs nothing.
async function ensureMedia(clip: Clip) {
  if (clip.media) return clip.media;
  if (!clip.src) throw new Error("This clip has no video to edit yet.");
  const blob = await (await fetch(clip.src)).blob();
  const { id, url } = await uploadVideo(blob);
  library.update(clip.id, { media: id, src: workerUrl(url) });
  return id;
}

export function EditWorkspace({ clip }: { clip: Clip }) {
  const router = useRouter();
  const [request, setRequest] = useState("Cut the dead air, make it 15 seconds, add captions");
  const [phase, setPhase] = useState<Phase>("idle");
  const [plan, setPlan] = useState<Plan>();
  const [kept, setKept] = useState<Selection>(new Set());
  const [progress, setProgress] = useState({ value: 0, stage: "" });
  const [output, setOutput] = useState<{ src: string; seconds?: number }>();
  const [error, setError] = useState<string>();
  const idemKey = useRef("");
  const unwatch = useRef<() => void>(undefined);
  useEffect(() => () => unwatch.current?.(), []);

  const steps: Step[] = plan?.steps ?? [];
  const chosen = steps.filter((s) => kept === "all" || kept.has(s.id));

  const fail = (e: unknown, back: Phase) => {
    setError(e instanceof Error ? e.message : String(e));
    setPhase(back);
  };

  const makePlan = async () => {
    setPhase("planning");
    setError(undefined);
    try {
      const next = await planEdit(request, clip.seconds);
      if (next.steps.length === 0) return fail(new Error("Nothing in that request maps to an edit. Try naming a change, like “add captions”."), "idle");
      setPlan(next);
      setKept(new Set(next.steps.map((s) => s.id)));
      idemKey.current = crypto.randomUUID();
      setPhase("ready");
    } catch (e) {
      fail(e, "idle");
    }
  };

  const run = async () => {
    if (phase === "running") return; // and the Idempotency-Key makes a repeat request return the same job
    setPhase("running");
    setError(undefined);
    setProgress({ value: 0, stage: "Uploading" });
    try {
      const media = await ensureMedia(clip);
      const job = await startJob({ media, seconds: clip.seconds, steps: chosen }, idemKey.current);
      unwatch.current = watchJob(job.id, (j) => {
        setProgress({ value: j.progress, stage: j.stage });
        if (j.status === "done" && j.output) {
          setOutput({ src: workerUrl(j.output) });
          setPhase("done");
        }
        if (j.status === "failed") fail(new Error(j.error ?? "The edit failed."), "ready");
      });
    } catch (e) {
      fail(e, "ready");
    }
  };

  const keep = () => {
    if (!output) return;
    const id = `${clip.id}-${crypto.randomUUID().slice(0, 8)}`;
    library.add({ ...clip, id, title: `${clip.title} (edit)`, src: output.src, media: undefined, seconds: output.seconds ?? clip.seconds, source: "edited", parentId: clip.id });
    router.push("/library");
  };

  const panel = (
    <>
      <SectionHead title="Plain-English edit">
        <Badge variant="neutral" size="S">Open model</Badge>
      </SectionHead>
      <TextArea label="Describe the change" value={request} onChange={(v) => { setRequest(v); if (phase === "ready") setPhase("idle"); }} isDisabled={phase === "running"} styles={style({ width: "full" })} />
      {error && (
        <InlineAlert variant="negative">
          <Heading>That didn’t work</Heading>
          <Content>{error}</Content>
        </InlineAlert>
      )}
      {phase === "idle" && (
        <Button variant="accent" size="L" isDisabled={!request.trim()} onPress={makePlan} styles={style({ width: "full" })}>Plan edit</Button>
      )}
      {phase !== "idle" && (
        <div className={style({ display: "flex", flexDirection: "column", gap: 8 })}>
          <span className={style({ font: "ui-sm", color: "neutral-subdued" })}>Edit checklist · untick a step to skip it</span>
          <PlanList
            steps={steps}
            kept={kept}
            onKeptChange={(k) => { setKept(k); idemKey.current = crypto.randomUUID(); }}
            isLoading={phase === "planning"}
            isLocked={phase === "running" || phase === "done"}
          />
          {!!plan?.skipped?.length && (
            <span className={style({ font: "detail-sm", color: "neutral-subdued" })}>
              Not available in this editor build: {plan.skipped.join(", ")}.
            </span>
          )}
        </div>
      )}
      {phase === "ready" && (
        <Button variant="accent" size="L" isDisabled={chosen.length === 0} onPress={run} styles={style({ width: "full" })}>
          <Text>Run · {totalCost(chosen) ? usd(totalCost(chosen)) : "free"}</Text>
        </Button>
      )}
      {phase === "running" && <ProgressBar label={progress.stage || "Queued"} value={progress.value} styles={style({ width: "full" })} />}
      {phase === "done" && (
        <ButtonGroup styles={style({ width: "full" })}>
          <Button variant="secondary" onPress={() => { setOutput(undefined); setPhase("ready"); idemKey.current = crypto.randomUUID(); }}>Undo</Button>
          <Button variant="accent" onPress={keep}>Keep as new version</Button>
        </ButtonGroup>
      )}
    </>
  );

  return (
    <Workspace panel={panel}>
      <SectionHead title={clip.title} meta={plan && phase !== "idle" && phase !== "planning" ? `Planned by ${plannerLabel(plan)}` : undefined}>
        <ActionButton isQuiet onPress={() => router.push("/create")}>
          <ChevronLeft />
          <Text>Back to Create</Text>
        </ActionButton>
      </SectionHead>
      <CompareStage clip={clip} output={output?.src} onOutputSeconds={(s) => setOutput((o) => o && { ...o, seconds: s })} />
    </Workspace>
  );
}
