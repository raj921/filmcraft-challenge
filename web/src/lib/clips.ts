// Seed library. Stills and the sample ad are local assets, so the demo works offline.
export type Clip = {
  id: string;
  title: string;
  poster: string;
  seconds: number;
  preset: string;
  source: "generated" | "uploaded" | "edited";
  src?: string;
  media?: string; // the worker's content-addressed upload id, once uploaded
  parentId?: string;
  progress?: number; // 0–99 while rendering; absent when done
};

export const SAMPLE_AD: Clip = {
  id: "sample-ad",
  title: "Sample ad: late-night café",
  poster: "/sample/ad.jpg",
  src: "/sample/ad.mp4",
  seconds: 20,
  preset: "Handheld",
  source: "uploaded",
};

export const SEED_CLIPS: Clip[] = [
  { id: "c1", title: "Sunlit coastal lifestyle ad", poster: "/media/j1.jpg", seconds: 8, preset: "FPV drone", source: "generated" },
  { id: "c2", title: "Golden hour beauty close-up", poster: "/media/j2.jpg", seconds: 5, preset: "Dolly in", source: "generated" },
  { id: "c3", title: "Urban cycling campaign", poster: "/media/j3.jpg", seconds: 10, preset: "Whip pan", source: "generated" },
  { id: "c4", title: "Amber studio product reveal", poster: "/media/j4.jpg", seconds: 9, preset: "Handheld", source: "generated" },
  { id: "c5", title: "Fresh herb packaging shot", poster: "/media/j5.jpg", seconds: 7, preset: "Crane up", source: "generated" },
  { id: "c6", title: "Candle brand portrait", poster: "/media/j6.jpg", seconds: 6, preset: "Orbit", source: "generated" },
  { id: "c7", title: "Bathroom skincare routine", poster: "/media/j7.jpg", seconds: 10, preset: "Snorricam", source: "generated" },
  SAMPLE_AD,
];

export const timecode = (s: number) => {
  const total = Math.round(s);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};
