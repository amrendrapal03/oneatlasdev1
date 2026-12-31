import { blendedPrice } from "@/lib/format";
import type { Model } from "@/lib/types";

/** What a metric measures. Sets its colour everywhere (see globals.css). */
export type Family = "quality" | "cost" | "size" | "reach" | "time";

export type Board = {
  key: string;
  family: Family;
  label: string;
  title: string;
  description: string;
  metric: string;
  /** Higher is better unless `ascending` is set. */
  value: (model: Model) => number | null;
  ascending?: boolean;
  format: "count" | "index" | "elo" | "price" | "tokens" | "date" | "ratio";
};

const dayNumber = (iso: string | null) => (iso ? Date.parse(`${iso.length === 7 ? `${iso}-01` : iso}T00:00:00Z`) / 86_400_000 : null);

export const BOARDS: Board[] = [
  {
    key: "reach",
    family: "reach",
    label: "Most available",
    title: "Most available models",
    description: "Ranked by how many providers serve the model. Wide availability is the clearest public signal of adoption.",
    metric: "Providers",
    value: (model) => model.providers.length,
    format: "count",
  },
  {
    key: "intelligence",
    family: "quality",
    label: "Intelligence",
    title: "Smartest models",
    description: "Ranked by the current Intelligence Index, a composite of knowledge, reasoning, science, coding, and office work.",
    metric: "Index",
    value: (model) => model.intelligence,
    format: "index",
  },
  {
    key: "coding",
    family: "quality",
    label: "Coding",
    title: "Best at coding",
    description: "Ranked by the Coding Agent Index: how well a model writes and fixes code when it works as an agent.",
    metric: "Index",
    value: (model) => model.coding,
    format: "index",
  },
  {
    key: "agents",
    family: "quality",
    label: "Agents",
    title: "Best at agent work",
    description: "Ranked by Terminal-Bench 4.1: the share of multi-step jobs a model finishes alone in a computer terminal.",
    metric: "Index",
    value: (model) => model.metadata?.domains?.terminal_bench ?? null,
    format: "index",
  },
  {
    key: "design",
    family: "quality",
    label: "Design Arena",
    title: "Best at design",
    description: "Ranked by average Design Arena Elo across every category the model has entered.",
    metric: "Elo",
    value: (model) => model.arenaElo,
    format: "elo",
  },
  {
    key: "value",
    family: "cost",
    label: "Best value",
    title: "Most intelligence per dollar",
    description: "Intelligence Index points per dollar of blended price (3 parts input to 1 part output, per million tokens).",
    metric: "Points per $",
    value: (model) => {
      const price = blendedPrice(model.cost.input, model.cost.output);
      if (model.intelligence === null || price === null || price === 0) return null;
      return model.intelligence / price;
    },
    format: "ratio",
  },
  {
    key: "cheapest",
    family: "cost",
    label: "Cheapest",
    title: "Lowest price",
    description: "Blended catalog price per million tokens, 3 parts input to 1 part output. Free models are left out.",
    metric: "Blended $/M",
    value: (model) => {
      const price = blendedPrice(model.cost.input, model.cost.output);
      return price === null || price === 0 ? null : price;
    },
    ascending: true,
    format: "price",
  },
  {
    key: "context",
    family: "size",
    label: "Longest context",
    title: "Longest context window",
    description: "Maximum context window in tokens.",
    metric: "Context",
    value: (model) => model.context,
    format: "tokens",
  },
  {
    key: "newest",
    family: "time",
    label: "Newest",
    title: "Newest releases",
    description: "Ordered by release date.",
    metric: "Released",
    value: (model) => dayNumber(model.releaseDate),
    format: "date",
  },
];

export function getBoard(key: string) {
  return BOARDS.find((board) => board.key === key) ?? null;
}

export type Ranked = { model: Model; value: number; rank: number };

const cache = new WeakMap<readonly Model[], Map<string, Ranked[]>>();

export function rankCached(models: readonly Model[], board: Board) {
  let boards = cache.get(models);
  if (!boards) {
    boards = new Map();
    cache.set(models, boards);
  }
  let ranked = boards.get(board.key);
  if (!ranked) {
    ranked = rank(models, board);
    boards.set(board.key, ranked);
  }
  return ranked;
}

export function positionsOf(models: readonly Model[], id: string) {
  return BOARDS.map((board) => {
    const ranked = rankCached(models, board);
    const index = ranked.findIndex((row) => row.model.id === id);
    return index === -1 ? null : { board, rank: ranked[index].rank, value: ranked[index].value, of: ranked.length };
  }).filter((item): item is { board: Board; rank: number; value: number; of: number } => item !== null);
}

export function formatBoardValue(format: Board["format"], value: number) {
  switch (format) {
    case "count":
      return value.toLocaleString("en-US");
    case "index":
      return value.toFixed(1);
    case "elo":
      return Math.round(value).toLocaleString("en-US");
    case "ratio":
      return value >= 100 ? Math.round(value).toLocaleString("en-US") : value.toFixed(1);
    case "price":
      return value < 0.01 ? `$${Number(value.toPrecision(2))}` : `$${value.toFixed(2)}`;
    case "tokens":
      return value >= 1_000_000 ? `${Number((value / 1_000_000).toFixed(2))}M` : `${Math.round(value / 1000)}K`;
    case "date": {
      const date = new Date(value * 86_400_000);
      return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
    }
  }
}

export function rank(models: readonly Model[], board: Board): Ranked[] {
  const scored = models
    .map((model) => ({ model, value: board.value(model) }))
    .filter((row): row is { model: Model; value: number } => row.value !== null);
  scored.sort((a, b) => {
    const diff = board.ascending ? a.value - b.value : b.value - a.value;
    return diff || (b.model.lastUpdated ?? "").localeCompare(a.model.lastUpdated ?? "") || a.model.name.localeCompare(b.model.name);
  });
  let previous: number | null = null;
  let current = 0;
  return scored.map((row, index) => {
    if (row.value !== previous) current = index + 1;
    previous = row.value;
    return { ...row, rank: current };
  });
}

export const boardHref = (key: string) => `/rankings/${key}/`;

/** Boards about price, size, or reach list thousands of untested models, so they open on the tested ones. */
export const isQuality = (board: Board) => board.format === "index" || board.format === "elo" || board.key === "value";
