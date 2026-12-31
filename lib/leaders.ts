import { scoreOf } from "@/lib/benchmarks";
import { getModel } from "@/lib/data";
import { factsFor } from "@/lib/facts";
import { pickModels } from "@/lib/pick-data";
import { CLOSE_ELO, CLOSE_SHARE, MIN_PROVIDERS, type PickModel } from "@/lib/picks";
import type { Model } from "@/lib/types";
import type { RankRow } from "@/components/rank-board";

/*
 * The picks that sit above a leaderboard. Being first is one way to win. These name the others:
 * nearly as good for less, open, cheap, and new.
 */

export type LeaderPick = { tag: string; why: string; model: PickModel; value: number };

const CHEAP = 1;

/** Models with a price, carrying only the one score a chart needs. */
export function fieldOn(key: string): PickModel[] {
  return pickModels().flatMap((pick) => {
    const model = getModel(pick.id);
    const value = model ? scoreOf(model, key) : null;
    return value === null ? [] : [{ ...pick, scores: { [key]: value }, reads: [] }];
  });
}

export function leadersOn(field: PickModel[], key: string, elo: boolean): LeaderPick[] {
  const score = (model: PickModel) => model.scores[key] ?? 0;
  const ranked = [...field].sort((a, b) => score(b) - score(a) || a.blended - b.blended);
  if (ranked.length === 0) return [];
  const top = ranked[0];
  const behind = (model: PickModel) => (model.id === top.id ? "Top of the board" : elo ? `${Math.round(score(top) - score(model))} Elo behind the leader` : `${Math.round((score(model) / score(top)) * 100)}% of the top score`);
  const cost = (model: PickModel) => {
    const part = Math.round((model.blended / top.blended) * 100);
    return part < 1 ? "under 1% of the cost" : part <= 100 ? `${part}% of the cost` : `${(model.blended / top.blended).toFixed(1)}× the cost`;
  };
  const picks: LeaderPick[] = [];
  const add = (tag: string, model: PickModel | undefined, why?: string) => {
    if (model && !picks.some((pick) => pick.model.id === model.id)) picks.push({ tag, model, value: score(model), why: why ?? `${behind(model)}, ${cost(model)}` });
  };
  add("Strongest", top, `Highest of ${ranked.length} current models`);
  add(
    "Best value",
    ranked.filter((model) => model.providers >= MIN_PROVIDERS && model.blended < top.blended && (elo ? score(top) - score(model) <= CLOSE_ELO : score(model) >= score(top) * CLOSE_SHARE)).sort((a, b) => a.blended - b.blended)[0],
  );
  add("Best open", ranked.find((model) => model.open));
  add(`Best under $${CHEAP}`, ranked.find((model) => model.blended < CHEAP));
  add("Second lab", ranked.find((model) => model.lab.id !== top.lab.id));
  add("Newest strong", [...ranked.slice(0, 20)].sort((a, b) => (b.released ?? "").localeCompare(a.released ?? ""))[0]);
  return picks.slice(0, 6);
}

/** For boards about price, size, or reach: who is good among the first thirty with a main score. */
export function leadersAmong(ids: string[]): LeaderPick[] {
  const all = new Map(pickModels().map((model) => [model.id, model]));
  const near = ids
    .map((id) => all.get(id))
    .filter((model): model is PickModel => model !== undefined && model.scores.intelligence !== undefined)
    .slice(0, 30);
  const score = (model: PickModel) => model.scores.intelligence ?? 0;
  const smart = [...near].sort((a, b) => score(b) - score(a) || a.blended - b.blended);
  const picks: LeaderPick[] = [];
  const add = (tag: string, model: PickModel | undefined) => {
    if (model && !picks.some((pick) => pick.model.id === model.id)) picks.push({ tag, model, value: score(model), why: `Number ${ids.indexOf(model.id) + 1} of ${ids.length} tested models here` });
  };
  add("First with a main score", near[0]);
  add("Strongest near the top", smart[0]);
  add("Best open near the top", smart.find((model) => model.open));
  add("Second lab", smart.find((model) => model.lab.id !== smart[0]?.lab.id));
  add("Cheapest near the top", [...smart].sort((a, b) => a.blended - b.blended)[0]);
  return picks;
}

export function toRankRow(model: Model, rank: number, value: number, display: string): RankRow {
  return {
    id: model.id,
    name: model.name,
    lab: model.lab,
    rank,
    value,
    display,
    providerCount: model.providers.length,
    context: model.context,
    outputLimit: model.outputLimit,
    input: model.cost.input,
    output: model.cost.output,
    releaseDate: model.releaseDate,
    openWeights: model.openWeights,
    reads: model.input,
    reasoning: model.reasoning,
    tools: model.toolCall,
    json: model.structuredOutput,
    intelligence: model.intelligence,
    tests: factsFor(model).tests,
  };
}
