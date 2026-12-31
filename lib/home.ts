import { DOMAIN_BENCHMARKS, INDEX_BENCHMARKS } from "@/lib/benchmarks";
import { getModel, listLabs, listModels, providerBrand, snapshotDay } from "@/lib/data";
import { factsFor } from "@/lib/facts";
import { boardModels } from "@/lib/pick-data";
import type { BoardModel } from "@/lib/picks";
import type { Brand, Model } from "@/lib/types";

/* Numbers behind the lower half of the home page. All of them come straight from the catalog. */

const smart = (model: BoardModel) => model.scores.intelligence ?? -1;

/** The most able models from each lab, so one maker does not fill the list. */
export function shortlist(size: number, perLab = 2): BoardModel[] {
  const seen = new Map<string, number>();
  const names = new Set<string>();
  return [...boardModels()]
    .filter((model) => smart(model) >= 0 && model.providers >= 3)
    .sort((a, b) => smart(b) - smart(a))
    .filter((model) => {
      // A reseller can appear as the maker of a model it only hosts. The first entry is the real one.
      if (names.has(model.name)) return false;
      names.add(model.name);
      const count = seen.get(model.lab.id) ?? 0;
      seen.set(model.lab.id, count + 1);
      return count < perLab;
    })
    .slice(0, size);
}

export type OpenGap = { key: string; label: string; closed: { model: BoardModel; score: number }; open: { model: BoardModel; score: number } };

/** Best closed and best open model on every test scored out of 100. */
export function openGaps(): OpenGap[] {
  const models = boardModels();
  return [...INDEX_BENCHMARKS.filter((bench) => bench.unit === "index"), ...DOMAIN_BENCHMARKS].flatMap((bench) => {
    const best = (open: boolean) => {
      const top = models.filter((model) => model.open === open && model.scores[bench.key] !== undefined).sort((a, b) => (b.scores[bench.key] ?? 0) - (a.scores[bench.key] ?? 0))[0];
      return top ? { model: top, score: top.scores[bench.key] ?? 0 } : null;
    };
    const closed = best(false);
    const open = best(true);
    return closed && open ? [{ key: bench.key, label: bench.label, closed, open }] : [];
  });
}

export type Saving = { model: BoardModel; other: number; provider: Brand; cached: number | null };

/** Closed models cost about the same everywhere, so the saving is in waiting for batch jobs. */
export function batchSavings(size: number): Saving[] {
  return shortlist(40, 3)
    .filter((model) => !model.open && model.batch !== null && model.batch < model.blended)
    .slice(0, size)
    .map((model) => ({ model, other: model.batch ?? 0, provider: model.lab, cached: model.cacheRead !== null && model.input > 0 ? 1 - model.cacheRead / model.input : null }));
}

/** Open models are sold by many hosts, so the saving is in shopping around. */
export function hostSavings(size: number): Saving[] {
  return shortlist(60, 3).flatMap((model) => {
    const record = getModel(model.id);
    const low = record ? factsFor(record).low : undefined;
    return model.open && low && low.blended < model.blended * 0.95 ? [{ model, other: low.blended, provider: providerBrand(low.provider), cached: null }] : [];
  }).slice(0, size);
}

const HIDDEN = /(abliterated|uncensored|obliterat)/i;
const daysAgo = (days: number) => new Date(Date.parse(snapshotDay()) - days * 86_400_000).toISOString().slice(0, 10);

/** Each links to the Models table with the same filter, so the counts must agree. */
const NEEDS: { label: string; query: string; test: (model: Model) => boolean }[] = [
  { label: "A whole codebase or book in one go", query: "context=1000", test: (model) => (model.context ?? 0) >= 1_000_000 },
  { label: "Replies of 128K tokens or more", query: "output=128", test: (model) => (model.outputLimit ?? 0) >= 128_000 },
  { label: "Weights you can download and host", query: "has=open", test: (model) => model.openWeights === true },
  { label: "Input under $0.50 per 1M tokens", query: "price=0.5", test: (model) => model.cost.input !== null && model.cost.input <= 0.5 },
  { label: "PDFs read directly", query: "has=pdf", test: (model) => model.input.includes("pdf") },
  { label: "Audio understood", query: "has=audio", test: (model) => model.input.includes("audio") },
  { label: "Video understood", query: "has=video", test: (model) => model.input.includes("video") },
  { label: "Answers in a JSON shape you define", query: "has=structured", test: (model) => model.structuredOutput === true },
  { label: "Thinking you can turn up or down", query: "has=effort", test: (model) => Boolean(factsFor(model).effort) },
  { label: "Batch prices for jobs that can wait", query: "has=batch", test: (model) => Boolean(factsFor(model).batch) },
  { label: "30 or more providers to switch between", query: "supply=30", test: (model) => model.providers.length >= 30 },
  { label: "Something new from the last 30 days", query: "age=30", test: (model) => (model.releaseDate ?? "") >= daysAgo(30) },
];

export type NeedRow = { label: string; href: string; count: number; best: BoardModel | undefined; value: BoardModel | undefined };

export function needRows(): NeedRow[] {
  const tested = listModels().filter((model) => factsFor(model).tests > 0 && !HIDDEN.test(`${model.name} ${model.id} ${model.lab}`));
  const picks = new Map(boardModels().map((model) => [model.id, model]));
  return NEEDS.map((need) => {
    const fit = tested.filter(need.test);
    const rated = fit
      .map((model) => picks.get(model.id))
      .filter((model): model is BoardModel => model !== undefined && smart(model) >= 0)
      .sort((a, b) => smart(b) - smart(a) || a.blended - b.blended);
    const best = rated[0];
    const value = best ? rated.filter((model) => smart(model) >= smart(best) * 0.7 && model.id !== best.id && model.blended < best.blended).sort((a, b) => a.blended - b.blended)[0] : undefined;
    return { label: need.label, href: `/models/?${need.query}`, count: fit.length, best, value };
  });
}

export type LabRank = { id: string; name: string; logo: boolean; models: number; open: number; best: BoardModel; cheapest: BoardModel; latest: Model | null };

/** Labs in order of their best model. */
export function labRanks(size: number): LabRank[] {
  const byLab = new Map<string, BoardModel[]>();
  const names = new Set<string>();
  const rated = boardModels().filter((model) => smart(model) >= 0).sort((a, b) => smart(b) - smart(a));
  for (const model of rated) {
    if (names.has(model.name)) continue;
    names.add(model.name);
    byLab.set(model.lab.id, [...(byLab.get(model.lab.id) ?? []), model]);
  }
  return listLabs()
    .flatMap((lab) => {
      const own = (byLab.get(lab.id) ?? []).sort((a, b) => smart(b) - smart(a));
      if (own.length === 0) return [];
      return [{ id: lab.id, name: lab.name, logo: lab.logo, models: lab.modelCount, open: lab.openCount, best: own[0], cheapest: [...own].sort((a, b) => a.blended - b.blended)[0], latest: lab.latest ? getModel(lab.latest) : null }];
    })
    .sort((a, b) => smart(b.best) - smart(a.best))
    .slice(0, size);
}
