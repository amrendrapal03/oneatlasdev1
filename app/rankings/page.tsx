import type { Metadata } from "next";
import Link from "@/components/link";
import { BrandLogo } from "@/components/brand-logo";
import { LeaderboardShell } from "@/components/leaderboard-shell";
import { PageIntro } from "@/components/page-intro";
import { cn } from "@/lib/cn";
import { labBrand, listModels } from "@/lib/data";
import { factsFor } from "@/lib/facts";
import { modelHref } from "@/lib/format";
import { pickModels } from "@/lib/pick-data";
import { boardHref, BOARDS, formatBoardValue, isQuality, rankCached } from "@/lib/rankings";

export const metadata: Metadata = {
  title: "AI model rankings",
  description: "Leaderboards for 1,000+ AI models: availability, intelligence, coding, agents, design, value, price, context, and release date.",
  alternates: { canonical: "/rankings" },
};

const ORDER = ["intelligence", "coding", "agents", "design", "value", "cheapest", "context", "reach", "newest"];
const TOP = 25;

export default function RankingsPage() {
  const models = listModels();
  const tested = models.filter((model) => factsFor(model).tests > 0);
  const boards = ORDER.flatMap((key) => {
    const board = BOARDS.find((item) => item.key === key);
    if (!board) return [];
    // Untested models would crowd out the ones people can judge.
    const ranked = rankCached(isQuality(board) ? models : tested, board);
    return [{ board, ranked, place: new Map(ranked.map((row) => [row.model.id, row.rank])) }];
  });
  const leaders = pickModels()
    .filter((model) => model.scores.intelligence !== undefined)
    .sort((a, b) => (b.scores.intelligence ?? 0) - (a.scores.intelligence ?? 0))
    .slice(0, TOP);

  return (
    <LeaderboardShell section="rankings" current="/rankings/" intro={<PageIntro title="Rankings" description="No model is first at everything. See where each one stands on nine boards, then open the board that matters most to you." />}>
      <section aria-labelledby="places-title">
        <h2 id="places-title" className="heading">
          Where the smartest {TOP} place
        </h2>
        <p className="mt-0.5 text-ink-2">Each number is the model’s position among tested models. Coral is a top-three place, and shading is the top ten percent.</p>
        <div className="sheet mt-3!">
          <table className="plain min-w-[58rem]">
            <thead>
              <tr>
                <th>Model</th>
                {boards.map(({ board, ranked }) => (
                  <th key={board.key} className="text-center!">
                    <Link href={boardHref(board.key)} className="block leading-tight font-semibold text-ink hover:text-primary hover:underline">
                      {board.label}
                    </Link>
                    of {ranked.length.toLocaleString("en-US")}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {leaders.map((model) => (
                <tr key={model.id}>
                  <td>
                    <span className="flex items-center gap-2.5 whitespace-nowrap">
                      <BrandLogo brand={model.lab} size="sm" />
                      <Link href={modelHref(model.id)} prefetch={false} className="font-medium hover:text-primary">
                        {model.name}
                      </Link>
                    </span>
                  </td>
                  {boards.map(({ board, ranked, place }) => {
                    const rank = place.get(model.id);
                    const high = rank !== undefined && rank <= Math.max(3, ranked.length * 0.1);
                    return (
                      <td key={board.key} className={cn("heat-cell", rank === undefined ? "text-faint" : rank <= 3 ? "font-semibold text-accent" : high ? "font-semibold" : "text-muted")} style={rank !== undefined && rank <= 3 ? { background: "var(--pick)" } : high ? { background: "color-mix(in srgb, var(--primary) 14%, var(--surface))" } : undefined}>
                        {rank === undefined ? "—" : rank.toLocaleString("en-US")}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="mt-10 grid gap-x-10 gap-y-9 md:grid-cols-2 xl:grid-cols-3">
        {boards.map(({ board, ranked }) => (
          <section key={board.key} aria-labelledby={`${board.key}-title`} className="min-w-0">
            <h2 id={`${board.key}-title`} className="heading border-b-[3px] border-[var(--primary)] pb-1.5">
              <Link href={boardHref(board.key)} className="hover:text-primary">
                {board.title}
              </Link>
            </h2>
            <ol>
              {ranked.slice(0, 7).map(({ model, value, rank }) => (
                  <li key={model.id} className="flex items-center gap-2.5 border-b border-hairline py-1.5">
                    <span className="w-5 shrink-0 text-muted">{rank}</span>
                    <BrandLogo brand={labBrand(model.lab)} size="xs" />
                    <Link href={modelHref(model.id)} prefetch={false} className="min-w-0 flex-1 truncate hover:text-primary">
                      {model.name}
                    </Link>
                    <span className="font-semibold">{formatBoardValue(board.format, value)}</span>
                  </li>
              ))}
            </ol>
            <p className="pt-2">
              <Link href={boardHref(board.key)} className="link">
                Full board
              </Link>
            </p>
          </section>
        ))}
      </div>
    </LeaderboardShell>
  );
}
