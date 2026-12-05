// Single source for camera-motion presets; the suffix is what the video model receives.
export type Preset = { id: string; label: string; hint: string; suffix: string };

export const PRESETS: Preset[] = [
  { id: "dolly-in", label: "Dolly in", hint: "Slow push toward the subject", suffix: "slow dolly-in camera move" },
  { id: "crane-up", label: "Crane up", hint: "Rise and reveal the scene", suffix: "crane up reveal shot" },
  { id: "orbit", label: "Orbit", hint: "Circle around the subject", suffix: "360 orbit around the subject" },
  { id: "whip-pan", label: "Whip pan", hint: "Fast blur to the side", suffix: "whip pan with motion blur" },
  { id: "handheld", label: "Handheld", hint: "Natural, slightly shaky", suffix: "handheld documentary camera" },
  { id: "bullet-time", label: "Bullet time", hint: "Frozen moment, camera moves", suffix: "bullet time frozen moment" },
  { id: "fpv", label: "FPV drone", hint: "Fast fly-through", suffix: "FPV drone fly-through" },
  { id: "snorricam", label: "Snorricam", hint: "Camera locked to the subject", suffix: "snorricam body-mounted shot" },
];
