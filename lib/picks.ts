import { formatPrice } from "@/lib/format";
import type { Brand } from "@/lib/types";

/*
 * Turns the catalog into a recommendation. Everything here is arithmetic on published scores and
 * list prices, and each pick carries the sentence that explains it.
 */

export type JobId = "everyday" | "coding" | "agents" | "operations" | "design" | "research" | "legal" | "finance" | "medical";

export type Job = {
  id: JobId;
  label: string;
  /** Reads after "for", as in "rated for coding". */
  noun: string;
  /** Key understood by scoreOf in lib/benchmarks.ts. */
  metric: string;
  test: string;
  elo?: boolean;
  /** Leaderboard that shows the full ranking. */
  board: string;
};

export const JOBS: Job[] = [
  { id: "everyday", label: "Everyday work", noun: "everyday work", metric: "intelligence", test: "Intelligence Index", board: "/rankings/intelligence/" },
  { id: "coding", label: "Coding", noun: "coding", metric: "coding", test: "Coding Agent Index", board: "/rankings/coding/" },
  { id: "agents", label: "Agents", noun: "agents", metric: "terminal_bench", test: "Terminal-Bench 4.1", board: "/rankings/agents/" },
  { id: "operations", label: "Business operations", noun: "business operations", metric: "strategy", test: "Strategy and Operations Index", board: "/benchmarks/strategy/" },
  { id: "design", label: "Design", noun: "design", metric: "arena", test: "Design Arena Elo", elo: true, board: "/rankings/design/" },
  { id: "research", label: "Hard research", noun: "hard research", metric: "hle", test: "Humanity's Last Exam", board: "/benchmarks/hle/" },
  { id: "legal", label: "Legal", noun: "legal work", metric: "legal", test: "Legal Index", board: "/benchmarks/legal/" },
  { id: "finance", label: "Finance", noun: "finance", metric: "finance", test: "Finance Index", board: "/benchmarks/finance/" },
  { id: "medical", label: "Medical", noun: "medical work", metric: "medical", test: "Medical Index", board: "/benchmarks/medical/" },
];

export const jobOf = (id: string) => JOBS.find((job) => job.id === id) ?? JOBS[0];

export type PickModel = {
  id: string;
  name: string;
  lab: Brand;
  scores: Partial<Record<string, number>>;
  input: number;
  output: number;
  blended: number;
  context: number | null;
  open: boolean;
  reads: string[];
  tools: boolean;
  json: boolean;
  providers: number;
  released: string | null;
};

/** Everything the home board can show about a model. */
export type BoardModel = PickModel & {
  outputLimit: number | null;
  reasoning: boolean;
  cacheRead: number | null;
  /** Blended price for delayed batch jobs. */
  batch: number | null;
  low: number | null;
  high: number | null;
  knowledge: string | null;
  /** Released in the 90 days before the catalog was updated. */
  fresh: boolean;
};

export type NeedId = "open" | "pdf" | "audio" | "video" | "long" | "batch" | "supply" | "new";

/**
 * Requirements worth a tick box: each one rules some rated models out. Tool calling and JSON are
 * missing on purpose, because every rated model has them and ticking them would change nothing.
 */
export const NEEDS: { id: NeedId; label: string; test: (model: BoardModel) => boolean }[] = [
  { id: "open", label: "Open weights", test: (model) => model.open },
  { id: "pdf", label: "Reads PDFs", test: (model) => model.reads.includes("pdf") },
  { id: "audio", label: "Hears audio", test: (model) => model.reads.includes("audio") },
  { id: "video", label: "Watches video", test: (model) => model.reads.includes("video") },
  { id: "long", label: "128K+ replies", test: (model) => (model.outputLimit ?? 0) >= 128_000 },
  { id: "batch", label: "Batch price", test: (model) => model.batch !== null },
  { id: "supply", label: "30+ providers", test: (model) => model.providers >= 30 },
  { id: "new", label: "New in 90 days", test: (model) => model.fresh },
];

/** A cheaper model counts as close when it keeps this share of the lead's score. */
export const CLOSE_SHARE = 0.85;
/** The same idea for Elo, which is a gap in points rather than a share. */
export const CLOSE_ELO = 200;
/** Workhorse and backup must be easy to buy from someone else. */
export const MIN_PROVIDERS = 3;

/** Elo has no true zero, so maps start just under the weakest entrants. */
export const ELO_FLOOR = 800;

export type Role = "lead" | "workhorse" | "backup";
export type Pick<M extends PickModel = PickModel> = { role: Role; model: M; score: number; reason: string };
export type Lineup<M extends PickModel = PickModel> = { picks: Pick<M>[]; eligible: M[]; rated: M[]; best: number };

const percent = (value: number) => {
  const whole = Math.round(value * 100);
  return whole < 1 ? "under 1%" : `${whole}%`;
};

/** Generic so that callers get back the same kind of model they passed in. */
export function lineup<M extends PickModel>(models: M[], job: Job, needs: readonly ((model: M) => boolean)[], capPerMillion: number | null): Lineup<M> {
  const score = (model: PickModel) => model.scores[job.metric] ?? 0;
  const rated = models.filter((model) => model.scores[job.metric] !== undefined);
  const best = Math.max(0, ...rated.map(score));
  const eligible = rated
    .filter((model) => needs.every((test) => test(model)) && (capPerMillion === null || model.blended <= capPerMillion))
    .sort((a, b) => score(b) - score(a) || a.blended - b.blended);
  if (eligible.length === 0) return { picks: [], eligible, rated, best };

  const lead = eligible[0];
  const narrowed = needs.length > 0 || capPerMillion !== null;
  const make = (role: Role, model: M, reason: string): Pick<M> => ({ role, model, score: score(model), reason });
  const picks: Pick<M>[] = [
    make(
      "lead",
      lead,
      score(lead) === best ? `Highest of ${rated.length} rated models` : narrowed ? `Highest of the ${eligible.length} that fit` : `Highest for ${job.noun}`,
    ),
  ];

  const close = (model: PickModel) => (job.elo ? score(lead) - score(model) <= CLOSE_ELO : score(model) >= score(lead) * CLOSE_SHARE);
  const workhorse = eligible
    .filter((model) => model.id !== lead.id && model.providers >= MIN_PROVIDERS && close(model) && model.blended < lead.blended)
    .sort((a, b) => a.blended - b.blended || score(b) - score(a))[0];
  if (workhorse) {
    const kept = job.elo ? `${Math.round(score(lead) - score(workhorse))} Elo behind` : `${percent(score(workhorse) / score(lead))} of the top score`;
    picks.push(make("workhorse", workhorse, `${kept}, ${percent(workhorse.blended / lead.blended)} of the cost`));
  }

  const used = new Set(picks.map((pick) => pick.model.id));
  const others = eligible.filter((model) => !used.has(model.id) && model.providers >= MIN_PROVIDERS);
  const usedLabs = new Set(picks.map((pick) => pick.model.lab.id));
  const open = lead.open ? undefined : others.find((model) => model.open && !usedLabs.has(model.lab.id));
  const rival = others.find((model) => !usedLabs.has(model.lab.id));
  if (open) picks.push(make("backup", open, "Top open model, yours to host"));
  else if (rival) picks.push(make("backup", rival, "Strongest from a second lab"));

  return { picks, eligible, rated, best };
}

export function describePrice(model: PickModel) {
  return `${formatPrice(model.input)} in, ${formatPrice(model.output)} out per 1M`;
}
