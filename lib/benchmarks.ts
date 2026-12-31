import type { Model } from "@/lib/types";

export type BenchmarkSource = "Artificial Analysis" | "Design Arena" | "model makers and public leaderboards";

export type Benchmark = {
  key: string;
  label: string;
  short: string;
  source: BenchmarkSource;
  unit: "index" | "elo";
  description: string;
  sourceUrl: string;
};

const AA_URL = "/benchmarks/";
const ARENA_URL = "/benchmarks/";
const MODELS_DEV_URL = "/benchmarks/";

export const INDEX_BENCHMARKS: Benchmark[] = [
  {
    key: "intelligence",
    label: "Intelligence Index",
    short: "Intelligence",
    source: "Artificial Analysis",
    unit: "index",
    description: "A composite of reasoning, knowledge, math, and coding evaluations.",
    sourceUrl: AA_URL,
  },
  {
    key: "coding",
    label: "Coding Agent Index",
    short: "Coding",
    source: "Artificial Analysis",
    unit: "index",
    description: "How well a model writes and fixes code when it works as an agent.",
    sourceUrl: AA_URL,
  },
  {
    key: "arena",
    label: "Design Arena",
    short: "Design Arena",
    source: "Design Arena",
    unit: "elo",
    description: "Average Elo across every Design Arena category the model has entered.",
    sourceUrl: ARENA_URL,
  },
];

export const DOMAIN_BENCHMARKS: Benchmark[] = [
  {
    key: "terminal_bench",
    label: "Terminal-Bench 4.1",
    short: "Terminal",
    source: "model makers and public leaderboards",
    unit: "index",
    description: "Multi-step jobs done alone in a computer terminal, version 4.1 only (%).",
    sourceUrl: MODELS_DEV_URL,
  },
  {
    key: "gpqa_diamond",
    label: "GPQA Diamond",
    short: "GPQA",
    source: "model makers and public leaderboards",
    unit: "index",
    description: "Graduate-level science reasoning accuracy (%).",
    sourceUrl: MODELS_DEV_URL,
  },
  {
    key: "swe_bench",
    label: "SWE-Bench Pro",
    short: "SWE-Pro",
    source: "model makers and public leaderboards",
    unit: "index",
    description: "Real software issues fixed, public set, first version only (%).",
    sourceUrl: MODELS_DEV_URL,
  },
  {
    key: "deep_swe",
    label: "DeepSWE 1.1",
    short: "DeepSWE",
    source: "model makers and public leaderboards",
    unit: "index",
    description: "Longer software engineering jobs, version 1.1 only (%).",
    sourceUrl: MODELS_DEV_URL,
  },
  {
    key: "hle",
    label: "Humanity's Last Exam",
    short: "HLE",
    source: "model makers and public leaderboards",
    unit: "index",
    description: "Expert questions across many subjects, answered without tools (%).",
    sourceUrl: MODELS_DEV_URL,
  },
  {
    key: "engineering",
    label: "Engineering Index",
    short: "Engineering",
    source: "Artificial Analysis",
    unit: "index",
    description: "Artificial Analysis index of engineering and technical problem solving.",
    sourceUrl: AA_URL,
  },
  {
    key: "medical",
    label: "Medical Index",
    short: "Medical",
    source: "Artificial Analysis",
    unit: "index",
    description: "Artificial Analysis healthcare and medical reasoning index.",
    sourceUrl: AA_URL,
  },
  {
    key: "finance",
    label: "Finance Index",
    short: "Finance",
    source: "Artificial Analysis",
    unit: "index",
    description: "Artificial Analysis finance and accounting index.",
    sourceUrl: AA_URL,
  },
  {
    key: "legal",
    label: "Legal Index",
    short: "Legal",
    source: "Artificial Analysis",
    unit: "index",
    description: "Artificial Analysis legal reasoning and analysis index.",
    sourceUrl: AA_URL,
  },
  {
    key: "strategy",
    label: "Strategy and Operations Index",
    short: "Strategy",
    source: "Artificial Analysis",
    unit: "index",
    description: "Artificial Analysis index of planning, analysis, and day-to-day business work.",
    sourceUrl: AA_URL,
  },
  {
    key: "economics",
    label: "Economics Index",
    short: "Economics",
    source: "Artificial Analysis",
    unit: "index",
    description: "Artificial Analysis index of economic reasoning and analysis.",
    sourceUrl: AA_URL,
  },
  {
    key: "multilingual",
    label: "Multilingual Index",
    short: "Multilingual",
    source: "Artificial Analysis",
    unit: "index",
    description: "Artificial Analysis cross-lingual reasoning and comprehension index.",
    sourceUrl: AA_URL,
  },
  {
    key: "cyber",
    label: "Cyber Index",
    short: "Cyber",
    source: "Artificial Analysis",
    unit: "index",
    description: "Artificial Analysis cybersecurity reasoning index.",
    sourceUrl: AA_URL,
  },
];

const ARENA_LABEL: Record<string, string> = {
  website: "Website",
  pdf: "PDF",
  codetovideo: "Code to video",
  uicomponent: "UI component",
  codecategories: "Code",
  gamedev: "Game dev",
  dataviz: "Data viz",
  "3d": "3D",
  svg: "SVG",
  asciiart: "ASCII art",
  mobileapps: "Mobile apps",
  webapps: "Web apps",
  fullstack: "Full stack",
  androidnative: "Android native",
  godotgamedev: "Godot game dev",
  "python-pptxslides": "Slides (python-pptx)",
  blender3d: "Blender 3D",
  spreadsheet: "Spreadsheet",
  agenticgamedev: "Agentic game dev",
  htmlslides: "HTML slides",
  agentichtmlslides: "Agentic HTML slides",
  "agenticslides(html)": "Agentic slides (HTML)",
  agenticslides: "Agentic slides",
  "agenticslides(python-pptx)": "Agentic slides (python-pptx)",
  pptxslides: "PPTX slides",
  graphicdesign: "Graphic design",
  image: "Image",
  logo: "Logo",
  imageediting: "Image editing",
};

export function arenaKey(category: string) {
  return `arena-${category.replace(/[^a-z0-9]+/gi, "-").replace(/-+$/, "").toLowerCase()}`;
}

export function arenaBenchmarks(models: readonly Model[]): (Benchmark & { category: string; count: number })[] {
  const counts = new Map<string, number>();
  for (const model of models) {
    for (const entry of model.metadata?.arena ?? []) {
      if (entry.elo !== null) counts.set(entry.category, (counts.get(entry.category) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([category, count]) => ({
      key: arenaKey(category),
      category,
      count,
      label: `Design Arena · ${ARENA_LABEL[category] ?? category}`,
      short: ARENA_LABEL[category] ?? category,
      source: "Design Arena" as const,
      unit: "elo" as const,
      description: `Head-to-head Elo from Design Arena votes in the ${ARENA_LABEL[category] ?? category} category.`,
      sourceUrl: ARENA_URL,
    }));
}

export function scoreOf(model: Model, key: string): number | null {
  if (key === "intelligence") return model.intelligence;
  if (key === "coding") return model.coding;
  if (key === "arena") return model.arenaElo;
  if (model.metadata?.domains && key in model.metadata.domains) {
    return model.metadata.domains[key] ?? null;
  }
  const entry = model.metadata?.arena.find((item) => arenaKey(item.category) === key);
  return entry?.elo ?? null;
}

export function arenaEntry(model: Model, key: string) {
  return model.metadata?.arena.find((item) => arenaKey(item.category) === key) ?? null;
}

/** How many published tests the site tracks: the main scores and the ones in specific fields. */
export const TESTS = INDEX_BENCHMARKS.length + DOMAIN_BENCHMARKS.length;
