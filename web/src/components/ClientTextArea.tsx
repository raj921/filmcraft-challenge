"use client";

import dynamic from "next/dynamic";
import type { ComponentProps } from "react";
import type { TextArea as S2TextArea } from "@react-spectrum/s2/TextArea";

// ponytail: Spectrum's TextArea adds a Chrome-only class via isChrome() during render — false on the
// server, true in Chrome — so SSR HTML and the first client render always differ and hydration fails.
// Client-only rendering skips the comparison. Ceiling: the textarea pops in after mount. Upgrade when
// S2 guards isChrome() behind useIsSSR, or drop this wrapper then.
type Props = ComponentProps<typeof S2TextArea>;

export const ClientTextArea = dynamic<Props>(
  () => import("@react-spectrum/s2/TextArea").then((m) => m.TextArea),
  { ssr: false },
);
