"use client";

import { useSyncExternalStore } from "react";
import { SEED_CLIPS, type Clip } from "./clips";

// ponytail: library lives in this browser's localStorage, ceiling: single browser, no sync; move to a database when accounts exist.
const KEY = "cutroom.library.v2";
const listeners = new Set<() => void>();
let cache: Clip[] | null = null;

function read(): Clip[] {
  if (cache) return cache;
  if (typeof window === "undefined") return SEED_CLIPS;
  try {
    cache = JSON.parse(localStorage.getItem(KEY) ?? "null") ?? SEED_CLIPS;
  } catch {
    cache = SEED_CLIPS;
  }
  return cache!;
}

function write(next: Clip[]) {
  cache = next;
  localStorage.setItem(KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

export const library = {
  add: (clip: Clip) => write([clip, ...read().filter((c) => c.id !== clip.id)]),
  update: (id: string, patch: Partial<Clip>) => write(read().map((c) => (c.id === id ? { ...c, ...patch } : c))),
  remove: (ids: Set<string>) => write(read().filter((c) => !ids.has(c.id))),
  get: (id: string) => read().find((c) => c.id === id),
};

export function useLibrary(): Clip[] {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    read,
    () => SEED_CLIPS,
  );
}
