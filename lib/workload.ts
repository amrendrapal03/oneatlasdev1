"use client";

import { useSyncExternalStore } from "react";

/*
 * How much people plan to use, in tokens a month. Kept in this browser and shared by every page,
 * so a price per million tokens always turns into the same monthly bill.
 */

export const VOLUMES = [
  { tokens: 10_000_000, label: "10M" },
  { tokens: 100_000_000, label: "100M" },
  { tokens: 1_000_000_000, label: "1B" },
  { tokens: 10_000_000_000, label: "10B" },
] as const;

export const DEFAULT_VOLUME = 100_000_000;
/** Used only to translate tokens into something familiar. */
export const TOKENS_PER_REQUEST = 2_000;

const KEY = "oneatlas:volume";
const listeners = new Set<() => void>();
let volume: number | null = null;

function read() {
  if (volume !== null) return volume;
  try {
    const saved = Number(localStorage.getItem(KEY));
    volume = VOLUMES.some((item) => item.tokens === saved) ? saved : DEFAULT_VOLUME;
  } catch {
    volume = DEFAULT_VOLUME;
  }
  return volume;
}

export function setVolume(next: number) {
  volume = next;
  try {
    localStorage.setItem(KEY, String(next));
  } catch {
    // Private browsing can refuse storage; the choice still works until the page closes.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useVolume() {
  return useSyncExternalStore(subscribe, read, () => DEFAULT_VOLUME);
}
