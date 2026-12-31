"use client";

import { useSyncExternalStore } from "react";
import type { Brand } from "@/lib/types";

/** Models picked for comparison. Kept in this browser so the selection follows people between pages. */
export type Pick = { id: string; name: string; lab: Brand };

export const MAX_PICKS = 4;
const KEY = "oneatlas:compare";
const EMPTY: Pick[] = [];
const listeners = new Set<() => void>();
let picks: Pick[] | null = null;

function read(): Pick[] {
  if (picks) return picks;
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    picks = Array.isArray(saved) ? (saved as Pick[]).filter((item) => item?.id && item?.lab?.id).slice(0, MAX_PICKS) : EMPTY;
  } catch {
    picks = EMPTY;
  }
  return picks;
}

export function setPicks(next: Pick[]) {
  picks = next.slice(0, MAX_PICKS);
  try {
    localStorage.setItem(KEY, JSON.stringify(picks));
  } catch {
    // Private browsing can refuse storage; the selection still works for this page.
  }
  listeners.forEach((listener) => listener());
}

export function togglePick(pick: Pick) {
  const current = read();
  if (current.some((item) => item.id === pick.id)) setPicks(current.filter((item) => item.id !== pick.id));
  else if (current.length < MAX_PICKS) setPicks([...current, pick]);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function usePicks() {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export { compareHref } from "@/lib/compare-href";
