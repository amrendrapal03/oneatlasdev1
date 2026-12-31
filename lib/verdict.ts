import { CLOSE_ELO, CLOSE_SHARE, JOBS, MIN_PROVIDERS, type Job, type PickModel } from "@/lib/picks";

/*
 * What a buyer wants to know about one model: is it any good, is it priced fairly, and what else
 * should they look at. Worked out from the same scores and prices as the map.
 */

export type Alternative = { title: string; note: string; model: PickModel };
export type Verdict = {
  job: Job;
  subject: PickModel;
  score: number;
  rank: number;
  of: number;
  best: number;
  headline: string;
  /** A model that beats this one on both score and price. */
  beatenBy: PickModel | null;
  alternatives: Alternative[];
};

export { TESTS } from "@/lib/benchmarks";

const times = (ratio: number) => (ratio >= 10 ? `${Math.round(ratio)}×` : `${Number(ratio.toFixed(1))}×`);
const percent = (ratio: number) => (ratio < 0.01 ? "under 1%" : `${Math.round(ratio * 100)}%`);

export function buildVerdict(all: PickModel[], id: string, asked?: Job): Verdict | null {
  const subject = all.find((model) => model.id === id);
  if (!subject) return null;
  const job = asked && subject.scores[asked.metric] !== undefined ? asked : JOBS.find((item) => subject.scores[item.metric] !== undefined);
  if (!job) return null;

  const score = (model: PickModel) => model.scores[job.metric] ?? 0;
  const rated = all.filter((model) => model.scores[job.metric] !== undefined).sort((a, b) => score(b) - score(a) || a.blended - b.blended);
  const own = score(subject);
  const rank = rated.findIndex((model) => score(model) === own) + 1;
  const others = rated.filter((model) => model.id !== id);
  const beatenBy = others.filter((model) => score(model) > own && model.blended <= subject.blended).sort((a, b) => score(b) - score(a))[0] ?? null;
  const saving = beatenBy ? Math.round((1 - beatenBy.blended / subject.blended) * 100) : 0;
  const headline =
    rank === 1
      ? `The strongest of ${rated.length} current models rated for ${job.noun}.`
      : `Ranks ${rank} of ${rated.length} for ${job.noun}. ${beatenBy ? `${beatenBy.name} scores higher ${saving > 0 ? `and costs ${saving}% less` : "for the same price"}.` : "Nothing at this price or below scores higher."}`;

  const price = (model: PickModel) => {
    const ratio = model.blended / subject.blended;
    return Math.abs(ratio - 1) < 0.02 ? "the same price" : ratio < 1 ? `${percent(ratio)} of the price` : `${times(ratio)} the price`;
  };
  const versus = (model: PickModel) => {
    if (job.elo) {
      const gap = Math.round(score(model) - own);
      return gap === 0 ? "The same Elo" : `${Math.abs(gap)} Elo ${gap > 0 ? "higher" : "lower"}`;
    }
    const ratio = own > 0 ? score(model) / own : 1;
    return ratio > 1.005 ? `Scores ${percent(ratio - 1)} higher` : ratio < 0.995 ? `Keeps ${percent(ratio)} of the score` : "About the same score";
  };

  const alternatives: Alternative[] = [];
  const add = (title: string, model: PickModel | undefined) => {
    if (model && !alternatives.some((item) => item.model.id === model.id)) alternatives.push({ title, model, note: `${versus(model)} for ${price(model)}` });
  };
  const easy = others.filter((model) => model.providers >= MIN_PROVIDERS);
  const close = (model: PickModel) => (job.elo ? own - score(model) <= CLOSE_ELO : score(model) >= own * CLOSE_SHARE);
  if (beatenBy) add("Better for no more money", beatenBy);
  add("Cheaper", easy.filter((model) => close(model) && model.blended < subject.blended * 0.95).sort((a, b) => a.blended - b.blended)[0]);
  add("Higher score", easy.filter((model) => (job.elo ? score(model) >= own + 25 : score(model) >= own * 1.05)).sort((a, b) => a.blended - b.blended || score(b) - score(a))[0]);
  if (!subject.open) add("Can be self-hosted", easy.find((model) => model.open));
  add("From another lab", easy.filter((model) => model.lab.id !== subject.lab.id && close(model) && !alternatives.some((item) => item.model.id === model.id)).sort((a, b) => Math.abs(Math.log(a.blended / subject.blended)) - Math.abs(Math.log(b.blended / subject.blended)) || score(b) - score(a))[0]);

  return { job, subject, score: own, rank, of: rated.length, best: score(rated[0]), headline, beatenBy, alternatives: alternatives.slice(0, 4) };
}

/** The rated field for one job, trimmed to what a small map needs. */
export function fieldFor(all: PickModel[], job: Job): PickModel[] {
  return all.filter((model) => model.scores[job.metric] !== undefined).map((model) => ({ ...model, scores: { [job.metric]: model.scores[job.metric] }, reads: [] }));
}

export function scoreText(value: number | null | undefined, elo = false) {
  if (value === null || value === undefined) return "—";
  return elo ? Math.round(value).toLocaleString("en-US") : value.toFixed(1);
}
