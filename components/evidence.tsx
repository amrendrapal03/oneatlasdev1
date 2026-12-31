import Link from "@/components/link";
import { labBrand } from "@/lib/data";
import { labHref } from "@/lib/format";
import type { Model } from "@/lib/types";

const BINS = 28;

/** What stands behind a leaderboard: how the scores spread, and which labs fill the top. */
export function Evidence({ ranked, show, spread }: { ranked: { model: Model; value: number }[]; show: (value: number) => string; /** Draw the distribution. Only makes sense for scores. */ spread: boolean }) {
  const top = ranked.slice(0, 100);
  const counts = new Map<string, number>();
  for (const { model } of top) counts.set(model.lab, (counts.get(model.lab) ?? 0) + 1);
  const labs = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const rest = labs.slice(6);

  const values = ranked.map((row) => row.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const median = [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
  const span = max - min || 1;
  const bins = Array.from({ length: BINS }, () => 0);
  for (const value of values) bins[Math.min(BINS - 1, Math.floor(((value - min) / span) * BINS))] += 1;
  const peak = Math.max(...bins);

  return (
    <div className="mb-4 grid gap-x-10 gap-y-5 lg:grid-cols-2">
      {spread && ranked.length > 2 ? (
        <figure>
          <figcaption className="flex justify-between text-[0.8125rem] text-muted">
            <span>How {ranked.length} scores spread</span>
            <span>Median {show(median)}</span>
          </figcaption>
          <div className="mt-1.5 flex h-12 items-end gap-[2px]" role="img" aria-label={`Scores run from ${show(min)} to ${show(max)}, with a median of ${show(median)}`}>
            {bins.map((count, index) => (
              <span key={index} title={`${count} ${count === 1 ? "model" : "models"}`} className={index === BINS - 1 ? "flex-1 bg-[var(--accent-fill)]" : "flex-1 bg-[var(--lilac)]"} style={{ height: count ? `${Math.max(6, (count / peak) * 100)}%` : "1px" }} />
            ))}
          </div>
          <p className="mt-1 flex justify-between text-[0.8125rem] text-muted" aria-hidden="true">
            <span>{show(min)}</span>
            <span>{show(max)}</span>
          </p>
        </figure>
      ) : null}
      <div>
        <p className="text-[0.8125rem] text-muted">Labs in the top {top.length}</p>
        <p className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1">
          {labs.slice(0, 6).map(([id, count]) => (
            <span key={id}>
              <Link href={labHref(id)} prefetch={false} className="link">
                {labBrand(id).name}
              </Link>{" "}
              <span className="font-semibold">{count}</span>
            </span>
          ))}
          {rest.length ? (
            <span className="text-muted">
              {rest.length} other {rest.length === 1 ? "lab" : "labs"} {rest.reduce((sum, [, count]) => sum + count, 0)}
            </span>
          ) : null}
        </p>
      </div>
    </div>
  );
}
