import type { Metadata } from "next";
import { BenchMatrix, type BenchColumn, type BenchGroup, type BenchRow } from "@/components/bench-matrix";
import { LeaderboardShell } from "@/components/leaderboard-shell";
import { PageIntro } from "@/components/page-intro";
import { arenaBenchmarks, DOMAIN_BENCHMARKS, INDEX_BENCHMARKS, scoreOf, type Benchmark } from "@/lib/benchmarks";
import { labsOf, listModels } from "@/lib/data";
import { packRows } from "@/lib/pack";
import { blendedPrice } from "@/lib/format";

export const metadata: Metadata = {
  title: "AI model benchmarks",
  description:
    "Intelligence and coding agent indexes, public tests, and Design Arena Elo for AI models, side by side.",
  alternates: { canonical: "/benchmarks" },
};

export default function BenchmarksPage() {
  const models = listModels();
  const arena = arenaBenchmarks(models);
  const defs: Benchmark[] = [...INDEX_BENCHMARKS, ...DOMAIN_BENCHMARKS, ...arena];
  const rows: BenchRow[] = models
    .map((model) => ({
      id: model.id,
      name: model.name,
      lab: model.lab,
      scores: Object.fromEntries(defs.map((bench) => [bench.key, scoreOf(model, bench.key)]).filter((entry): entry is [string, number] => entry[1] !== null)),
      blended: blendedPrice(model.cost.input, model.cost.output),
      providerCount: model.providers.length,
    }))
    .filter((row) => Object.keys(row.scores).length > 0);

  const toColumn = (bench: Benchmark): BenchColumn => ({
    key: bench.key,
    label: bench.short,
    title: `${bench.label}. ${bench.description} Source: ${bench.source}.`,
    unit: bench.unit,
    scored: rows.filter((row) => row.scores[bench.key] !== undefined).length,
  });
  const groups: BenchGroup[] = [
    { id: "core", label: "Core indexes", note: "Composite scores that sum up a model, and its average Design Arena Elo.", columns: INDEX_BENCHMARKS.map(toColumn) },
    { id: "domain", label: "Domain and coding", note: "How models do in specific fields and on well-known public tests.", columns: DOMAIN_BENCHMARKS.map(toColumn) },
    { id: "arena", label: "Design Arena", note: "Elo from head-to-head votes, one score per category.", columns: arena.map(toColumn) },
  ];

  return (
    <LeaderboardShell
      section="benchmarks"
      current="/benchmarks/"
      intro={<PageIntro
        title="Benchmarks"
        description="Every published score, side by side. The stronger the colour, the closer to the best in that column. Open a test to see who leads, who is nearly as good for less, and the full list."
        stats={[
          { value: String(models.filter((model) => model.intelligence !== null).length), label: "Indexed" },
          { value: String(models.filter((model) => model.arenaElo !== null).length), label: "In Design Arena" },
          { value: String(defs.length), label: "Benchmarks" },
        ]}
      />}
    >
      <div>
        <BenchMatrix packed={packRows(rows)} groups={groups} labs={labsOf(rows.map((row) => row.lab))} />
      </div>
    </LeaderboardShell>
  );
}
