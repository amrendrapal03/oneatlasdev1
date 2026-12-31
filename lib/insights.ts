import { listModels } from "@/lib/data";
import type { Model } from "@/lib/types";

export type MonthCount = { key: string; label: string; count: number };
export type Share = { label: string; count: number; total: number };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Model releases per calendar month, for the `span` months ending with the month of `asOf`. */
export function releasesByMonth(models: Model[], asOf: string, span = 12): MonthCount[] {
  const [year, month] = asOf.split("-").map(Number);
  const buckets: MonthCount[] = [];
  for (let back = span - 1; back >= 0; back--) {
    const index = year * 12 + (month - 1) - back;
    const y = Math.floor(index / 12);
    const m = index % 12;
    buckets.push({ key: `${y}-${String(m + 1).padStart(2, "0")}`, label: `${MONTHS[m]} ${String(y).slice(2)}`, count: 0 });
  }
  const lookup = new Map(buckets.map((bucket) => [bucket.key, bucket]));
  for (const model of models) {
    const bucket = model.releaseDate ? lookup.get(model.releaseDate.slice(0, 7)) : undefined;
    if (bucket) bucket.count += 1;
  }
  return buckets;
}

/** How many models support each headline capability. */
export function capabilityShares(models: Model[]): Share[] {
  const total = models.length;
  const count = (test: (model: Model) => boolean) => models.filter(test).length;
  return [
    { label: "Tool calling", count: count((model) => model.toolCall === true), total },
    { label: "Reasoning", count: count((model) => model.reasoning === true), total },
    { label: "Vision input", count: count((model) => model.input.includes("image")), total },
    { label: "Open weights", count: count((model) => model.openWeights === true), total },
  ];
}

/** Best score in the catalog for each main test, so a tint means the same thing on every page. */
export function catalogBest() {
  const top = (pick: (model: Model) => number | null) => Math.max(1, ...listModels().map((model) => pick(model) ?? 0));
  return { intelligence: top((model) => model.intelligence), coding: top((model) => model.coding), arena: top((model) => model.arenaElo) };
}
