import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { PageIntro } from "@/components/page-intro";
import { RankBoard, type RankRow } from "@/components/rank-board";
import { labBrand, labBrands, listModels } from "@/lib/data";
import { modelHref } from "@/lib/format";
import { BOARDS, formatBoardValue, rankCached, type Board } from "@/lib/rankings";

const SHADES = ["var(--ink)", "var(--ink-2)", "var(--muted)", "var(--faint)", "var(--line)", "var(--sunken)"];

export function RankingsView({ board }: { board: Board }) {
  const models = listModels();
  const ranked = rankCached(models, board);
  const rows: RankRow[] = ranked.map(({ model, value, rank }) => ({
    id: model.id,
    name: model.name,
    lab: model.lab,
    rank,
    value,
    display: formatBoardValue(board.format, value),
    providerCount: model.providers.length,
    context: model.context,
    input: model.cost.input,
    output: model.cost.output,
    releaseDate: model.releaseDate,
    openWeights: model.openWeights,
  }));

  const top = ranked.slice(0, 100);
  const counts = new Map<string, number>();
  for (const row of top) counts.set(row.model.lab, (counts.get(row.model.lab) ?? 0) + 1);
  const leaders = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const named = leaders.slice(0, 5);
  const other = leaders.slice(5).reduce((sum, [, count]) => sum + count, 0);
  const segments = [...named.map(([id, count]) => ({ id, name: labBrand(id).name, count })), ...(other ? [{ id: "other", name: "Other labs", count: other }] : [])];

  return (
    <section className="flex h-[calc(100dvh-6rem)] min-h-[44rem] flex-col md:h-[calc(100dvh-3.5rem)]">
      <div className="wrap flex min-h-0 flex-1 flex-col gap-4 pt-5 pb-4">
        <PageIntro
          title="Rankings"
          description={board.description}
          stats={[
            { value: ranked.length.toLocaleString("en-US"), label: "Ranked" },
            { value: board.metric, label: "Measure" },
          ]}
        />

        <nav aria-label="Leaderboards" className="seg strip max-w-full self-start">
          {BOARDS.map((item) => (
            <Link key={item.key} href={item.key === "reach" ? "/rankings/" : `/rankings/${item.key}/`} prefetch={true} aria-current={item.key === board.key ? "page" : undefined}>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="grid shrink-0 gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
          <ol className="grid gap-3 sm:grid-cols-3">
            {ranked.slice(0, 3).map((row, index) => {
              const lab = labBrand(row.model.lab);
              return (
                <li key={row.model.id}>
                  <Link href={modelHref(row.model.id)} className="surface flex items-center gap-3 px-4 py-3 transition-colors hover:border-ink">
                    <span className={index === 0 ? "mono w-5 text-[1.1rem] font-semibold text-accent" : "mono w-5 text-[1.1rem] font-semibold text-muted"}>{row.rank}</span>
                    <BrandLogo brand={lab} size="lg" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[0.88rem] font-semibold tracking-[-0.01em]">{row.model.name}</span>
                      <span className="block truncate text-[0.74rem] text-muted">{lab.name}</span>
                    </span>
                    <span className="mono text-[0.95rem] font-medium">{formatBoardValue(board.format, row.value)}</span>
                  </Link>
                </li>
              );
            })}
          </ol>

          <div className="surface px-4 py-3">
            <p className="text-[0.74rem] text-muted">Labs in the top {Math.min(100, top.length)}</p>
            <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-sunken" aria-hidden="true">
              {segments.map((segment, index) => (
                <span key={segment.id} style={{ width: `${(segment.count / top.length) * 100}%`, background: index === 0 ? "var(--accent)" : SHADES[index] }} />
              ))}
            </div>
            <ul className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1.5">
              {segments.map((segment) => (
                <li key={segment.id} className="inline-flex items-center gap-1.5 text-[0.74rem] text-ink-2">
                  {segment.id === "other" ? null : <BrandLogo brand={labBrand(segment.id)} size="xs" />}
                  {segment.name}
                  <span className="mono text-muted">{segment.count}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <RankBoard rows={rows} labs={labBrands()} metric={board.metric} ascending={board.ascending} />
      </div>
    </section>
  );
}
