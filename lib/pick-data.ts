import { DOMAIN_BENCHMARKS, scoreOf } from "@/lib/benchmarks";
import { getModel, labBrand, listModels, snapshotDay } from "@/lib/data";
import { blendedPrice } from "@/lib/format";
import { factsFor } from "@/lib/facts";
import type { BoardModel, PickModel } from "@/lib/picks";
import type { Model } from "@/lib/types";

const METRICS = ["intelligence", "coding", "arena", ...DOMAIN_BENCHMARKS.map((bench) => bench.key)];

/** Delayed batch endpoints, retired models, and stripped-down variants are not sensible defaults. */
const recommendable = (model: Model) =>
  model.status !== "deprecated" && !/(:batch|\(batch\)|abliterated|uncensored|obliterat)/i.test(`${model.name} ${model.id}`);

let cache: PickModel[] | null = null;

/** Every current model with a price and at least one published score. */
export function pickModels(): PickModel[] {
  if (cache) return cache;
  cache = [];
  for (const model of listModels()) {
    const blended = blendedPrice(model.cost.input, model.cost.output);
    if (!blended || !recommendable(model)) continue;
    const scores: Record<string, number> = {};
    for (const key of METRICS) {
      const value = scoreOf(model, key);
      if (value !== null) scores[key] = value;
    }
    if (Object.keys(scores).length === 0) continue;
    cache.push({
      id: model.id,
      name: model.name,
      lab: labBrand(model.lab),
      scores,
      input: model.cost.input ?? 0,
      output: model.cost.output ?? 0,
      blended,
      context: model.context,
      open: model.openWeights === true,
      reads: model.input,
      tools: model.toolCall === true,
      json: model.structuredOutput === true,
      providers: model.providers.length,
      released: model.releaseDate,
    });
  }
  return cache;
}

let board: BoardModel[] | null = null;

/** The same models with what the home board needs to compare them. */
export function boardModels(): BoardModel[] {
  if (board) return board;
  const since = new Date(Date.parse(snapshotDay()) - 90 * 86_400_000).toISOString().slice(0, 10);
  board = pickModels().flatMap((pick) => {
    const model = getModel(pick.id);
    if (!model) return [];
    const facts = factsFor(model);
    return [
      {
        ...pick,
        outputLimit: model.outputLimit,
        reasoning: model.reasoning === true,
        cacheRead: model.cost.cacheRead,
        batch: facts.batch?.blended ?? null,
        low: facts.low?.blended ?? null,
        high: facts.high?.blended ?? null,
        knowledge: model.knowledge,
        fresh: (model.releaseDate ?? "") >= since,
      },
    ];
  });
  return board;
}
