"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { CloseIcon, SearchIcon } from "@/components/icons";
import { Empty, HeadCell, Pad, Sheet, useRowWindow } from "@/components/sheet";
import { cn } from "@/lib/cn";
import { formatDate, formatPrice, formatTokens, modelHref } from "@/lib/format";
import type { Brand } from "@/lib/types";

export type RankRow = {
  id: string;
  name: string;
  lab: string;
  rank: number;
  value: number;
  display: string;
  providerCount: number;
  context: number | null;
  input: number | null;
  output: number | null;
  releaseDate: string | null;
  openWeights: boolean | null;
};

export function RankBoard({
  rows,
  labs,
  metric,
  ascending = false,
}: {
  rows: RankRow[];
  labs: Record<string, Brand>;
  metric: string;
  ascending?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [lab, setLab] = useState("all");
  const needle = query.trim().toLowerCase();

  const labOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of rows) counts.set(row.lab, (counts.get(row.lab) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => (labs[a[0]]?.name ?? a[0]).localeCompare(labs[b[0]]?.name ?? b[0]));
  }, [labs, rows]);

  const shown = useMemo(
    () =>
      rows.filter((row) => {
        if (lab !== "all" && row.lab !== lab) return false;
        if (!needle) return true;
        return `${row.name} ${row.id} ${labs[row.lab]?.name ?? row.lab}`.toLowerCase().includes(needle);
      }),
    [lab, labs, needle, rows],
  );

  const values = rows.map((row) => row.value);
  const best = ascending ? Math.min(...values) : Math.max(...values);
  const worst = ascending ? Math.max(...values) : Math.min(...values);
  const { ref, start, end } = useRowWindow(shown.length, `${needle}|${lab}`);
  const showProviders = metric !== "Providers";
  const cols = showProviders ? 8 : 7;

  const share = (value: number) => {
    if (best === worst) return 100;
    if (ascending) return Math.max(3, (Math.log(worst / value) / Math.log(worst / best)) * 100);
    return Math.max(3, ((value - Math.min(0, worst)) / (best - Math.min(0, worst))) * 100);
  };

  return (
    <div className="flex min-h-[26rem] flex-1 flex-col gap-3 md:min-h-0">
      <div className="flex flex-wrap items-center gap-2">
        <label className="field min-w-0 flex-1 basis-64 md:max-w-sm">
          <SearchIcon size={15} className="text-muted" />
          <span className="sr-only">Filter this board</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filter this board"
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent text-[0.84rem] outline-none placeholder:text-faint"
          />
          {query ? (
            <button type="button" onClick={() => setQuery("")} aria-label="Clear filter" className="cursor-pointer text-muted hover:text-ink">
              <CloseIcon size={14} />
            </button>
          ) : null}
        </label>
        <label>
          <span className="sr-only">Lab</span>
          <select value={lab} onChange={(event) => setLab(event.target.value)} className="select">
            <option value="all">All labs</option>
            {labOptions.map(([id, count]) => (
              <option key={id} value={id}>
                {labs[id]?.name ?? id} ({count})
              </option>
            ))}
          </select>
        </label>
        <p className="mono ml-auto text-[0.75rem] text-muted" aria-live="polite">
          {shown.length.toLocaleString("en-US")} ranked
        </p>
      </div>

      <div className="min-h-0 flex-1">
        {shown.length === 0 ? (
          <Empty>Nothing on this board matches.</Empty>
        ) : (
          <Sheet label="Ranking" width={980} scrollRef={ref}>
            <colgroup>
              <col style={{ width: 64 }} />
              <col style={{ width: 300 }} />
              <col style={{ width: 260 }} />
              {showProviders ? <col style={{ width: 96 }} /> : null}
              <col style={{ width: 96 }} />
              <col style={{ width: 88 }} />
              <col style={{ width: 88 }} />
              <col style={{ width: 120 }} />
            </colgroup>
            <thead>
              <tr>
                <HeadCell label="Rank" align="right" />
                <HeadCell label="Model" />
                <HeadCell label={metric} />
                {showProviders ? <HeadCell label="Providers" align="right" /> : null}
                <HeadCell label="Context" align="right" />
                <HeadCell label="Input" align="right" hint="$ per 1M tokens" />
                <HeadCell label="Output" align="right" hint="$ per 1M tokens" />
                <HeadCell label="Released" />
              </tr>
            </thead>
            <tbody>
              <Pad rows={start} cols={cols} />
              {shown.slice(start, end).map((row) => (
                <tr key={row.id}>
                  <td className="num">
                    <span className={cn(row.rank <= 3 ? "font-semibold text-ink" : "text-muted", row.rank === 1 && "text-accent")}>{row.rank}</span>
                  </td>
                  <th scope="row">
                    <span className="flex min-w-0 items-center gap-2.5">
                      <BrandLogo brand={labs[row.lab] ?? { id: row.lab, name: row.lab, logo: false }} size="md" />
                      <span className="min-w-0">
                        <Link href={modelHref(row.id)} prefetch={false} className="block truncate text-[0.84rem] leading-[1.15rem] font-medium hover:text-accent">
                          {row.name}
                        </Link>
                        <span className="block truncate text-[0.72rem] leading-4 text-muted">
                          {labs[row.lab]?.name ?? row.lab}
                          {row.openWeights ? " · Open weights" : ""}
                        </span>
                      </span>
                    </span>
                  </th>
                  <td>
                    <span className="flex items-center gap-3">
                      <span className="block h-1.5 flex-1 overflow-hidden rounded-full bg-sunken" aria-hidden="true">
                        <span className={cn("block h-full rounded-full", row.rank === 1 ? "bg-accent" : "bg-ink")} style={{ width: `${share(row.value)}%` }} />
                      </span>
                      <span className="num w-20 shrink-0">{row.display}</span>
                    </span>
                  </td>
                  {showProviders ? <td className="num">{row.providerCount}</td> : null}
                  <td className="num">{formatTokens(row.context)}</td>
                  <td className="num">{formatPrice(row.input)}</td>
                  <td className="num">{formatPrice(row.output)}</td>
                  <td className="text-[0.8rem] text-ink-2">{formatDate(row.releaseDate)}</td>
                </tr>
              ))}
              <Pad rows={shown.length - end} cols={cols} />
            </tbody>
          </Sheet>
        )}
      </div>
    </div>
  );
}
