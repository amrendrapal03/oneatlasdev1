import type { Metadata } from "next";
import { CompareView, type CompareModel } from "@/components/compare-view";
import { PageIntro } from "@/components/page-intro";
import { listModels } from "@/lib/data";

export const metadata: Metadata = {
  title: "Compare AI models side by side",
  description: "Compare pricing, context windows, modalities, capabilities, and benchmark scores across AI models.",
  alternates: { canonical: "/compare" },
};

export default function ComparePage() {
  const initialModels: CompareModel[] = [...listModels()]
    .sort((a, b) => (b.intelligence ?? -1) - (a.intelligence ?? -1) || b.offeringCount - a.offeringCount)
    .slice(0, 50)
    .map((m) => ({
      id: m.id,
      name: m.name,
      lab: m.lab,
      family: m.family,
      type: m.type,
      status: m.status ?? "active",
      open_weights: Boolean(m.openWeights),
      reasoning: Boolean(m.reasoning),
      tool_call: Boolean(m.toolCall),
      structured_output: m.structuredOutput,
      modalities: { input: m.input, output: m.output },
      limit: { context: m.context, input: m.inputLimit, output: m.outputLimit },
      cost: { input: m.cost.input, output: m.cost.output, cacheRead: m.cost.cacheRead },
      benchmarks: {
        intelligence: m.intelligence,
        coding: m.coding,
        agentic: m.agentic,
        arena_elo: m.arenaElo,
      },
      providers: m.providers,
      offering_count: m.offeringCount,
      release_date: m.releaseDate,
    }));

  return (
    <section className="wrap py-8 space-y-6">
      <PageIntro
        title="Compare Models"
        description="Select up to 4 AI models to compare pricing, context limits, capabilities, and benchmarks side by side."
      />
      <CompareView initialModels={initialModels} />
    </section>
  );
}
