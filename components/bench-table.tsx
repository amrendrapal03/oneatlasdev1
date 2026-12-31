"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { CloseIcon, SearchIcon } from "@/components/icons";
import { Empty, HeadCell, Pad, Sheet, useRowWindow } from "@/components/sheet";
import { cn } from "@/lib/cn";
import { formatPrice, modelHref } from "@/lib/format";
import type { Brand } from "@/lib/types";

export type BenchColumn = { key: string; label: string; hint: string; unit: "index" | "elo" };

export type BenchRow = {
  id: string;
  name: string;
  lab: string;
  scores: Record<string, number | null>;
  blended: number | null;
  providerCount: number;
};

export function BenchTable({
  rows,
  columns,
  labs,
}: {
  rows: BenchRow[];
  columns: BenchColumn[];
  labs: Record<string, Brand>;
}) {
  const [query, setQuery] = useState("");
  const [lab, setLab] = useState("all");
  const [scoredOnly, setScoredOnly] = useState(false);
  const [sort, setSort] = useState<{ key: string; dir: "asc" | "desc" }>({ key: columns[0].key, dir: "desc" });
  const needle = query.trim().toLowerCase();

  const labOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of rows) counts.set(row.lab, (counts.get(row.lab) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => (labs[a[0]]?.name ?? a[0]).localeCompare(labs[b[0]]?.name ?? b[0]));
  }, [labs, rows]);

  const best = useMemo(() => {
    const out: Record<string, number> = {};
    for (const column of columns) {
      out[column.key] = Math.max(...rows.map((row) => row.scores[column.key] ?? -Infinity));
    }
    return out;
  }, [columns, rows]);

  const shown = useMemo(() => {
    const filtered = rows.filter((row) => {
      if (lab !== "all" && row.lab !== lab) return false;
      if (scoredOnly && columns.every((column) => row.scores[column.key] === null)) return false;
      if (!needle) return true;
      return `${row.name} ${row.id} ${labs[row.lab]?.name ?? row.lab}`.toLowerCase().includes(needle);
    });
    const pick = (row: BenchRow) =>
      sort.key === "name" ? row.name.toLowerCase() : sort.key === "blended" ? row.blended : sort.key === "providers" ? row.providerCount : row.scores[sort.key];
    const factor = sort.dir === "asc" ? 1 : -1;
    return filtered.sort((a, b) => {
      const x = pick(a);
      const y = pick(b);
      if (x === null && y === null) return a.name.localeCompare(b.name);
      if (x === null) return 1;
      if (y === null) return -1;
      if (typeof x === "string" && typeof y === "string") return x.localeCompare(y) * factor;
      return ((x as number) - (y as number)) * factor;
    });
  }, [columns, lab, labs, needle, rows, scoredOnly, sort]);

  const width = 300 + columns.length * 104 + 96 + 96;
  const { ref, start, end } = useRowWindow(shown.length, `${needle}|${lab}|${scoredOnly}|${sort.key}|${sort.dir}`);
  const toggleSort = (key: string) =>
    setSort((current) => (current.key === key ? { key, dir: current.dir === "asc" ? "desc" : "asc" } : { key, dir: key === "name" || key === "blended" ? "asc" : "desc" }));

  const colCount = columns.length + 3;

  return (
    <div className="flex min-h-[26rem] flex-1 flex-col gap-3 md:min-h-0">
      <div className="flex flex-wrap items-center gap-2">
        <label className="field min-w-0 flex-1 basis-64 md:max-w-sm">
          <SearchIcon size={15} className="text-muted" />
          <span className="sr-only">Filter models</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filter by name, id, lab"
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
        <button type="button" className="toggle" aria-pressed={scoredOnly} onClick={() => setScoredOnly((value) => !value)}>
          Scored only
        </button>
        <p className="mono ml-auto text-[0.75rem] text-muted" aria-live="polite">
          {shown.length.toLocaleString("en-US")} models
        </p>
      </div>

      <div className="min-h-0 flex-1">
        {shown.length === 0 ? (
          <Empty>Nothing matches these filters.</Empty>
        ) : (
          <Sheet label="Benchmark scores" width={width} scrollRef={ref}>
            <colgroup>
              <col style={{ width: 300 }} />
              {columns.map((column) => (
                <col key={column.key} style={{ width: 104 }} />
              ))}
              <col style={{ width: 96 }} />
              <col style={{ width: 96 }} />
            </colgroup>
            <thead>
              <tr>
                <HeadCell label="Model" pin sort={sort.key === "name" ? sort.dir : null} onSort={() => toggleSort("name")} />
                {columns.map((column) => (
                  <HeadCell
                    key={column.key}
                    label={column.label}
                    hint={column.hint}
                    align="right"
                    sort={sort.key === column.key ? sort.dir : null}
                    onSort={() => toggleSort(column.key)}
                  />
                ))}
                <HeadCell label="Blended $" hint="3:1 input to output, $ per 1M" align="right" sort={sort.key === "blended" ? sort.dir : null} onSort={() => toggleSort("blended")} />
                <HeadCell label="Providers" align="right" sort={sort.key === "providers" ? sort.dir : null} onSort={() => toggleSort("providers")} />
              </tr>
            </thead>
            <tbody>
              <Pad rows={start} cols={colCount} />
              {shown.slice(start, end).map((row) => (
                <tr key={row.id}>
                  <th scope="row" data-pin="">
                    <span className="flex min-w-0 items-center gap-2.5">
                      <BrandLogo brand={labs[row.lab] ?? { id: row.lab, name: row.lab, logo: false }} size="md" />
                      <span className="min-w-0">
                        <Link href={`${modelHref(row.id)}#benchmarks`} prefetch={false} className="block truncate text-[0.84rem] leading-[1.15rem] font-medium hover:text-accent">
                          {row.name}
                        </Link>
                        <span className="block truncate text-[0.72rem] leading-4 text-muted">{labs[row.lab]?.name ?? row.lab}</span>
                      </span>
                    </span>
                  </th>
                  {columns.map((column) => {
                    const value = row.scores[column.key];
                    const top = value !== null && value === best[column.key];
                    return (
                      <td key={column.key} className={cn("num", value === null && "text-faint!", top && "font-semibold text-accent")}>
                        {value === null ? "—" : column.unit === "elo" ? Math.round(value) : value.toFixed(1)}
                        {top ? <span className="sr-only"> (highest)</span> : null}
                      </td>
                    );
                  })}
                  <td className="num">{formatPrice(row.blended)}</td>
                  <td className="num text-muted">{row.providerCount}</td>
                </tr>
              ))}
              <Pad rows={shown.length - end} cols={colCount} />
            </tbody>
          </Sheet>
        )}
      </div>
    </div>
  );
}
