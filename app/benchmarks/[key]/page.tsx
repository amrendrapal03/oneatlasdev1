import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BrandLogo } from "@/components/brand-logo";
import { Meter, Section } from "@/components/detail";
import { ExternalIcon } from "@/components/icons";
import { Crumbs } from "@/components/page-intro";
import { arenaBenchmarks, arenaEntry, DOMAIN_BENCHMARKS, INDEX_BENCHMARKS, scoreOf } from "@/lib/benchmarks";
import { cn } from "@/lib/cn";
import { labBrand, listModels } from "@/lib/data";
import { formatPrice, formatScore, formatTokens, modelHref } from "@/lib/format";

type Params = { key: string };

export const dynamicParams = false;

function allBenchmarks() {
  return [...INDEX_BENCHMARKS, ...DOMAIN_BENCHMARKS, ...arenaBenchmarks(listModels())];
}

export function generateStaticParams() {
  return allBenchmarks().map((bench) => ({ key: bench.key }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { key } = await params;
  const bench = allBenchmarks().find((item) => item.key === key);
  if (!bench) return { title: "Benchmark not found" };
  return {
    title: `${bench.label} leaderboard`,
    description: `${bench.description} Every scored model, ranked.`,
    alternates: { canonical: `/benchmarks/${bench.key}` },
  };
}

export default async function BenchmarkPage({ params }: { params: Promise<Params> }) {
  const key = (await params).key;
  const benches = allBenchmarks();
  const bench = benches.find((item) => item.key === key);
  if (!bench) notFound();

  const isArena = key.startsWith("arena-");
  const ranked = listModels()
    .map((model) => ({ model, value: scoreOf(model, key) }))
    .filter((row): row is { model: ReturnType<typeof listModels>[number]; value: number } => row.value !== null)
    .sort((a, b) => b.value - a.value);

  const values = ranked.map((row) => row.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const median = values.length ? values[Math.floor(values.length / 2)] : null;
  const fmt = (value: number) => (bench.unit === "elo" ? String(Math.round(value)) : formatScore(value));

  const BINS = 24;
  const span = max - min || 1;
  const bins = Array.from({ length: BINS }, () => 0);
  for (const value of values) bins[Math.min(BINS - 1, Math.floor(((value - min) / span) * BINS))] += 1;
  const peak = Math.max(...bins, 1);

  const related = benches.filter((item) => item.key !== key && (isArena ? item.key.startsWith("arena-") : !item.key.startsWith("arena-")));

  return (
    <article className="wrap-narrow py-6 md:py-8">
      <Crumbs items={[{ href: "/benchmarks/", label: "Benchmarks" }, { label: bench.label }]} />

      <header className="mt-4 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <h1 className="title">{bench.label}</h1>
          <p className="mt-2 text-[0.92rem] leading-relaxed text-ink-2">{bench.description}</p>
          <a href={bench.sourceUrl} className="link mt-2 inline-flex items-center gap-1 text-[0.8rem] text-muted" rel="noopener">
            Published by {bench.source}
            <ExternalIcon size={12} />
          </a>
        </div>
        <dl className="flex gap-6">
          {[
            ["Models scored", String(ranked.length)],
            ["Top score", ranked.length ? fmt(max) : "—"],
            ["Median", median === null ? "—" : fmt(median)],
          ].map(([label, value]) => (
            <div key={label}>
              <dd className="mono text-[1.15rem] font-medium tracking-[-0.03em]">{value}</dd>
              <dt className="text-[0.72rem] text-muted">{label}</dt>
            </div>
          ))}
        </dl>
      </header>

      <div className="surface mt-6 px-5 pt-5 pb-3">
        <p className="text-[0.74rem] text-muted">Distribution of scores</p>
        <div className="mt-3 flex h-24 items-end gap-[3px]" role="img" aria-label={`Scores range from ${fmt(min)} to ${fmt(max)}`}>
          {bins.map((count, index) => (
            <span
              key={index}
              className={cn("flex-1 rounded-t-[3px]", index === BINS - 1 ? "bg-accent" : "bg-ink/80")}
              style={{ height: `${Math.max(count ? 6 : 2, (count / peak) * 100)}%`, opacity: count ? 1 : 0.15 }}
              title={`${count} models`}
            />
          ))}
        </div>
        <div className="mono mt-1.5 flex justify-between text-[0.7rem] text-muted">
          <span>{fmt(min)}</span>
          <span>{fmt(max)}</span>
        </div>
      </div>

      <Section title="Leaderboard" note={`${ranked.length} models`} className="mt-5">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[46rem] text-[0.84rem]">
            <thead>
              <tr className="bg-canvas text-left text-[0.72rem] text-muted">
                <th className="w-14 py-2 pr-3 pl-5 text-right font-medium">#</th>
                <th className="px-3 py-2 font-medium">Model</th>
                <th className="w-[30%] px-3 py-2 font-medium">Score</th>
                {isArena ? <th className="px-3 py-2 text-right font-medium">Win rate</th> : null}
                <th className="px-3 py-2 text-right font-medium">Context</th>
                <th className="px-3 py-2 text-right font-medium">Input $</th>
                <th className="py-2 pr-5 pl-3 text-right font-medium">Output $</th>
              </tr>
            </thead>
            <tbody>
              {ranked.map((row, index) => {
                const lab = labBrand(row.model.lab);
                const entry = isArena ? arenaEntry(row.model, key) : null;
                return (
                  <tr key={row.model.id} className="border-t border-hairline hover:bg-hover">
                    <td className={cn("num py-2 pr-3 pl-5", index === 0 ? "font-semibold text-accent" : "text-muted")}>{index + 1}</td>
                    <td className="px-3 py-2">
                      <Link href={modelHref(row.model.id)} className="flex min-w-0 items-center gap-2.5 hover:text-accent">
                        <BrandLogo brand={lab} size="sm" />
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{row.model.name}</span>
                          <span className="block truncate text-[0.72rem] text-muted">{lab.name}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="px-3 py-2">
                      <span className="flex items-center gap-3">
                        <Meter value={row.value - (bench.unit === "elo" ? min - 20 : 0)} max={bench.unit === "elo" ? max - min + 20 : 100} accent={index === 0} />
                        <span className="num w-12 shrink-0">{fmt(row.value)}</span>
                      </span>
                    </td>
                    {isArena ? <td className="num px-3 py-2">{entry?.winRate === null || entry?.winRate === undefined ? "—" : `${entry.winRate.toFixed(1)}%`}</td> : null}
                    <td className="num px-3 py-2">{formatTokens(row.model.context)}</td>
                    <td className="num px-3 py-2">{formatPrice(row.model.cost.input)}</td>
                    <td className="num py-2 pr-5 pl-3">{formatPrice(row.model.cost.output)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>

      <nav aria-label="Other benchmarks" className="mt-6">
        <p className="text-[0.74rem] text-muted">{isArena ? "Other Design Arena categories" : "Other benchmarks"}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {related.map((item) => (
            <Link key={item.key} href={`/benchmarks/${item.key}/`} className="pill hover:border-ink">
              {item.short}
            </Link>
          ))}
          {isArena ? null : (
            <Link href="/benchmarks/" className="pill hover:border-ink">
              All benchmarks
            </Link>
          )}
        </div>
      </nav>
    </article>
  );
}
