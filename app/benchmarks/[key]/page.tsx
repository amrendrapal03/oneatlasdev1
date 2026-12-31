import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Evidence } from "@/components/evidence";
import { LeaderStage } from "@/components/leader-stage";
import { LeaderboardShell } from "@/components/leaderboard-shell";
import { PageIntro } from "@/components/page-intro";
import { Podium } from "@/components/podium";
import { RankBoard } from "@/components/rank-board";
import { arenaBenchmarks, arenaEntry, DOMAIN_BENCHMARKS, INDEX_BENCHMARKS, scoreOf } from "@/lib/benchmarks";
import { labsOf, listModels } from "@/lib/data";
import { formatScore } from "@/lib/format";
import { fieldOn, leadersOn, toRankRow } from "@/lib/leaders";
import { packRows } from "@/lib/pack";
import { slim } from "@/lib/slim";
import type { Job } from "@/lib/picks";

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

  const elo = bench.unit === "elo";
  const fmt = (value: number) => (elo ? Math.round(value).toLocaleString("en-US") : formatScore(value));
  const rows = ranked.map(({ model, value }, index) => ({ ...toRankRow(model, index + 1, value, fmt(value)), winRate: isArena ? (arenaEntry(model, key)?.winRate ?? null) : undefined }));
  const field = fieldOn(key);
  const job: Job = { id: "everyday", label: bench.label, noun: bench.short, metric: key, test: bench.label.replace("Design Arena · ", ""), elo, board: `/benchmarks/${key}/` };

  return (
    <LeaderboardShell
      section="benchmarks"
      current={`/benchmarks/${key}/`}
      intro={
        <PageIntro title={bench.label.replace("Design Arena · ", "Design Arena: ")} description={`${bench.description} Source: ${bench.source}.`}>
          <Podium rows={ranked.slice(0, 3).map((row) => ({ model: row.model, display: fmt(row.value) }))} />
        </PageIntro>
      }
    >
      <LeaderStage picks={leadersOn(field, key, elo)} field={slim(field)} job={job} title={`${job.test} against cost`} />
      <Evidence ranked={ranked} show={fmt} spread />
      <RankBoard key={key} packed={packRows(rows)} labs={labsOf(rows.map((row) => row.lab))} metric={elo ? "Elo" : "Score"} best={ranked[0]?.value} elo={elo} winRate={isArena} hash="#benchmarks" />
    </LeaderboardShell>
  );
}
