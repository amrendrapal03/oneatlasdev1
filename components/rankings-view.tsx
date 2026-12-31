import { Evidence } from "@/components/evidence";
import { LeaderStage } from "@/components/leader-stage";
import { LeaderboardShell } from "@/components/leaderboard-shell";
import { PageIntro } from "@/components/page-intro";
import { Podium } from "@/components/podium";
import { RankBoard } from "@/components/rank-board";
import { labsOf, listModels } from "@/lib/data";
import { factsFor } from "@/lib/facts";
import { slim } from "@/lib/slim";
import { fieldOn, leadersAmong, leadersOn, toRankRow } from "@/lib/leaders";
import { packRows } from "@/lib/pack";
import { JOBS, type Job } from "@/lib/picks";
import { boardHref, formatBoardValue, isQuality, rank, rankCached, type Board } from "@/lib/rankings";

const METRIC: Record<string, string> = { design: "arena", agents: "terminal_bench" };

export function RankingsView({ board }: { board: Board }) {
  const ranked = rankCached(listModels(), board);
  const show = (value: number) => formatBoardValue(board.format, value);
  const testedFirst = !isQuality(board);
  // Untested models are fetched only if someone opens the full list.
  const rows = (testedFirst ? ranked.filter((row) => factsFor(row.model).tests > 0) : ranked).map((row) => toRankRow(row.model, row.rank, row.value, show(row.value)));
  const tested = isQuality(board) ? ranked : rank(listModels().filter((model) => factsFor(model).tests > 0), board);
  const quality = board.format === "index" || board.format === "elo";
  const metric = quality ? (METRIC[board.key] ?? board.key) : "intelligence";
  const job: Job = JOBS.find((item) => item.metric === metric) ?? JOBS[0];
  const field = fieldOn(metric);
  const picks = quality ? leadersOn(field, metric, Boolean(job.elo)) : leadersAmong(tested.map((row) => row.model.id));

  return (
    <LeaderboardShell
      section="rankings"
      current={boardHref(board.key)}
      intro={
        <PageIntro title={board.title} description={board.description}>
          <Podium rows={tested.slice(0, 3).map((row) => ({ model: row.model, display: show(row.value) }))} />
        </PageIntro>
      }
    >
      <LeaderStage picks={picks} field={slim(field)} job={job} title={`${job.test} against cost`} />
      <Evidence ranked={tested} show={show} spread={quality} />
      <RankBoard key={board.key} packed={packRows(rows)} more={testedFirst ? { board: board.key, total: ranked.length } : null} labs={labsOf(rows.map((row) => row.lab))} metric={board.metric} best={quality ? ranked[0]?.value : undefined} elo={board.format === "elo"} ascending={board.ascending} hash={quality ? "#benchmarks" : undefined} testedFirst={testedFirst} />
    </LeaderboardShell>
  );
}
