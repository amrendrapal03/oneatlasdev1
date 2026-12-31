import type { Metadata } from "next";
import { CompareView, type Choice, type CompareModel } from "@/components/compare-view";
import { PageIntro } from "@/components/page-intro";
import { arenaBenchmarks, DOMAIN_BENCHMARKS, scoreOf } from "@/lib/benchmarks";
import { compareFacts } from "@/lib/compare-facts";
import { labsOf, listModels } from "@/lib/data";

export const metadata: Metadata = {
  title: "Compare AI models side by side",
  description: "Compare pricing, context windows, modalities, capabilities, and benchmark scores across AI models.",
  alternates: { canonical: "/compare" },
};

export default function ComparePage() {
  const ranked = [...listModels()].sort((a, b) => (b.intelligence ?? -1) - (a.intelligence ?? -1) || b.offeringCount - a.offeringCount);
  // The smartest model from each of three labs, so the page arrives with a comparison already drawn.
  const labs = new Set<string>();
  const trio = ranked.filter((model) => model.intelligence !== null && !labs.has(model.lab) && labs.add(model.lab)).slice(0, 3);
  const top: Choice[] = ranked.slice(0, 12).map((model) => ({ id: model.id, name: model.name, lab: model.lab, providers: model.providers.length, score: model.intelligence }));
  const initial: CompareModel[] = trio
    .map((model) => ({
      id: model.id,
      name: model.name,
      lab: model.lab,
      family: model.family,
      type: model.type,
      status: model.status ?? "active",
      open_weights: model.openWeights,
      reasoning: model.reasoning,
      tool_call: model.toolCall,
      structured_output: model.structuredOutput,
      temperature: model.temperature,
      attachment: model.attachment,
      modalities: { input: model.input, output: model.output },
      limit: { context: model.context, input: model.inputLimit, output: model.outputLimit },
      cost: { input: model.cost.input, output: model.cost.output, cacheRead: model.cost.cacheRead, cacheWrite: model.cost.cacheWrite },
      benchmarks: {
        intelligence: model.intelligence,
        coding: model.coding,
        arena_elo: model.arenaElo,
        ...Object.fromEntries(DOMAIN_BENCHMARKS.map((bench) => [bench.key, scoreOf(model, bench.key)])),
      },
      providers: model.providers,
      offering_count: model.offeringCount,
      knowledge: model.knowledge,
      release_date: model.releaseDate,
      last_updated: model.lastUpdated,
      facts: compareFacts(model),
    }));

  return (
    <div className="wrap">
      <PageIntro title="Compare models" description="Up to four side by side: scores, bills for five kinds of work, limits, features, and risk. The best in each row is in coral." />
      <div>
        <CompareView labs={labsOf(top.map((model) => model.lab))} initial={initial} top={top} categories={arenaBenchmarks(listModels()).map((bench) => ({ key: bench.key, label: bench.short }))} />
      </div>
    </div>
  );
}
