import type { Metadata } from "next";
import Link from "next/link";
import { BenchTable, type BenchColumn, type BenchRow } from "@/components/bench-table";
import { BrandLogo } from "@/components/brand-logo";
import { PageIntro } from "@/components/page-intro";
import { arenaBenchmarks, DOMAIN_BENCHMARKS, INDEX_BENCHMARKS, scoreOf } from "@/lib/benchmarks";
import { labBrand, labBrands, listModels } from "@/lib/data";
import { blendedPrice, formatScore } from "@/lib/format";

export const metadata: Metadata = {
  title: "AI model benchmarks",
  description:
    "Intelligence, Coding, and Agentic indexes and Design Arena Elo for 1,000+ AI models, side by side.",
  alternates: { canonical: "/benchmarks" },
};

export default function BenchmarksPage() {
  const models = listModels();
  const arena = arenaBenchmarks(models);
  const defs = [...INDEX_BENCHMARKS, ...DOMAIN_BENCHMARKS, ...arena.slice(0, 6)];
  const columns: BenchColumn[] = defs.map((bench) => ({
    key: bench.key,
    label: bench.short,
    hint: `${bench.label} · ${bench.source}`,
    unit: bench.unit,
  }));
  const rows: BenchRow[] = models
    .map((model) => ({
      id: model.id,
      name: model.name,
      lab: model.lab,
      scores: Object.fromEntries(defs.map((bench) => [bench.key, scoreOf(model, bench.key)])),
      blended: blendedPrice(model.cost.input, model.cost.output),
      providerCount: model.providers.length,
    }))
    .filter((row) => Object.values(row.scores).some((v) => v !== null));

  const summaries = INDEX_BENCHMARKS.map((bench) => {
    const scored = models
      .map((model) => ({ model, value: scoreOf(model, bench.key) }))
      .filter((row): row is { model: (typeof models)[number]; value: number } => row.value !== null)
      .sort((a, b) => b.value - a.value);
    return { bench, count: scored.length, leader: scored[0] ?? null };
  });

  return (
    <section className="flex min-h-screen flex-col md:h-[calc(100dvh-3.5rem)] md:min-h-[44rem]">
      <div className="wrap flex min-h-0 flex-1 flex-col gap-4 pt-5 pb-4">
        <PageIntro
          title="Benchmarks"
          description="Published scores for every model, side by side. The best score in each column is highlighted."
          stats={[
            { value: String(models.filter((model) => model.intelligence !== null).length), label: "Indexed" },
            { value: String(models.filter((model) => model.arenaElo !== null).length), label: "In Design Arena" },
            { value: String(INDEX_BENCHMARKS.length + DOMAIN_BENCHMARKS.length + arena.length), label: "Benchmarks" },
          ]}
        />

        <ul className="grid shrink-0 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {summaries.map(({ bench, count, leader }) => (
            <li key={bench.key}>
              <Link href={`/benchmarks/${bench.key}/`} prefetch={true} className="surface block px-4 py-3 transition-colors hover:border-ink">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="text-[0.86rem] font-semibold tracking-[-0.01em]">{bench.label}</span>
                  <span className="text-[0.7rem] text-muted">{count} scored</span>
                </span>
                {leader ? (
                  <span className="mt-2 flex items-center gap-2">
                    <BrandLogo brand={labBrand(leader.model.lab)} size="sm" />
                    <span className="min-w-0 flex-1 truncate text-[0.8rem] text-ink-2">{leader.model.name}</span>
                    <span className="mono text-[0.84rem] font-semibold text-accent">
                      {bench.unit === "elo" ? Math.round(leader.value) : formatScore(leader.value)}
                    </span>
                  </span>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>

        <nav aria-label="Domain and coding benchmarks" className="strip flex shrink-0 items-center gap-1.5 pb-0.5">
          <span className="shrink-0 pr-1 text-[0.74rem] text-muted">Domain &amp; Coding</span>
          {DOMAIN_BENCHMARKS.map((bench) => (
            <Link key={bench.key} href={`/benchmarks/${bench.key}/`} className="pill shrink-0 hover:border-ink">
              {bench.short}
            </Link>
          ))}
        </nav>

        <nav aria-label="Design Arena categories" className="strip flex shrink-0 items-center gap-1.5 pb-0.5">
          <span className="shrink-0 pr-1 text-[0.74rem] text-muted">Design Arena</span>
          {arena.map((bench) => (
            <Link key={bench.key} href={`/benchmarks/${bench.key}/`} className="pill shrink-0 hover:border-ink">
              {bench.short}
              <span className="mono text-faint">{bench.count}</span>
            </Link>
          ))}
        </nav>

        <BenchTable rows={rows} columns={columns} labs={labBrands()} />
      </div>
    </section>
  );
}
