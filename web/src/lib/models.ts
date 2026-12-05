// Single source for model ids and prices (USD per second of output).
// ponytail: prices estimated from fal model pages (Dec 2026), ceiling: displayed cost can drift from billed cost; read from the fal API once billing is wired.
export type VideoModel = { id: string; label: string; perSecond: number };

export const GENERATE_MODELS: VideoModel[] = [
  { id: "fal-ai/wan/v2.6/image-to-video", label: "Wan 2.6", perSecond: 0.08 },
  { id: "fal-ai/ltx-2/image-to-video", label: "LTX-2", perSecond: 0.06 },
  { id: "fal-ai/kling-video/v3/image-to-video", label: "Kling 3.0", perSecond: 0.14 },
];


export const usd = (n: number) => `$${n.toFixed(2)}`;
