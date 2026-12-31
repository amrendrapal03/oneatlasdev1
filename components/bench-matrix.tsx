"use client";

import { useMemo, useState } from "react";
import Link from "@/components/link";
import { Score } from "@/components/score";
import { BrandLogo } from "@/components/brand-logo";
import { SortedTable, type Column } from "@/components/data-table";
import { FilterMenu, OptionList, SearchField, type Option } from "@/components/filter-menu";
import { Bill, brandOf, ModelName, Text } from "@/components/model-cells";
import { formatPrice, modelHref } from "@/lib/format";
import { unpackRows, type Packed } from "@/lib/pack";
import { VolumeControl } from "@/components/volume-control";
import type { Brand } from "@/lib/types";

export type BenchColumn = { key: string; label: string; title: string; unit: "index" | "elo"; scored: number };
export type BenchGroup = { id: string; label: string; note: string; columns: BenchColumn[] };
export type BenchRow = {
  id: string;
  name: string;
  lab: string;
  scores: Record<string, number>;
  blended: number | null;
  providerCount: number;
};

const show = (value: number, unit: "index" | "elo") => (unit === "elo" ? Math.round(value).toLocaleString("en-US") : value.toFixed(1));
const byName = (a: BenchRow, b: BenchRow) => a.name.localeCompare(b.name);

/** Every published score as a heatmap: the warmer the cell, the closer to that benchmark's best. */
export function BenchMatrix({ packed, groups, labs }: { packed: Packed<BenchRow>; groups: BenchGroup[]; labs: Record<string, Brand> }) {
  const rows = useMemo(() => unpackRows(packed), [packed]);
  const [groupId, setGroupId] = useState(groups[0].id);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const group = groups.find((item) => item.id === groupId) ?? groups[0];
  const needle = query.trim().toLowerCase();

  const scored = useMemo(() => rows.filter((row) => group.columns.some((column) => row.scores[column.key] !== undefined)), [group, rows]);

  const labOptions = useMemo<Option[]>(() => {
    const counts = new Map<string, number>();
    for (const row of scored) counts.set(row.lab, (counts.get(row.lab) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([id, count]) => ({ id, count, label: brandOf(labs, id).name, brand: brandOf(labs, id) }));
  }, [labs, scored]);

  const shown = useMemo(
    () => scored.filter((row) => (picked.length === 0 || picked.includes(row.lab)) && (!needle || `${row.name} ${row.id} ${brandOf(labs, row.lab).name}`.toLowerCase().includes(needle))),
    [labs, needle, picked, scored],
  );

  const ranges = useMemo(() => {
    const out: Record<string, { min: number; max: number; leader: BenchRow }> = {};
    for (const column of group.columns) {
      const holders = scored.filter((row) => row.scores[column.key] !== undefined).sort((a, b) => b.scores[column.key] - a.scores[column.key]);
      if (holders.length) out[column.key] = { max: holders[0].scores[column.key], min: holders[holders.length - 1].scores[column.key], leader: holders[0] };
    }
    return out;
  }, [group, scored]);

  const columns = useMemo<Column<BenchRow>[]>(
    () => [
      { key: "name", label: "Model", width: 236, first: "asc", sort: (row) => row.name.toLowerCase(), cell: (row) => <ModelName id={row.id} name={row.name} lab={brandOf(labs, row.lab)} hash="#benchmarks" /> },
      ...group.columns.map<Column<BenchRow>>((column) => ({
        key: column.key,
        label: column.label,
        hint: column.title,
        width: Math.max(96, column.label.length * 7.5 + 40),
        align: "center",
        sort: (row) => row.scores[column.key] ?? null,
        cell: (row) => {
          const value = row.scores[column.key];
          const range = ranges[column.key];
          if (value === undefined || !range) return <span className="text-faint">—</span>;
          const heat = range.max === range.min ? 1 : (value - range.min) / (range.max - range.min);
          return (
            <span className="heat" style={{ background: `color-mix(in srgb, var(--primary) ${Math.round(3 + heat ** 2.2 * 38)}%, var(--surface))` }}>
              <Score value={value} elo={column.unit === "elo"} />
            </span>
          );
        },
      })),
      { key: "blended", label: "Cost a month", hint: "At your monthly tokens, 3 parts input to 1 part output", width: 124, align: "right", first: "asc", sort: (row) => row.blended, cell: (row) => <Bill input={row.blended} output={row.blended} /> },
      { key: "providers", label: "Providers", width: 96, align: "right", sort: (row) => row.providerCount, cell: (row) => <Text value={String(row.providerCount)} /> },
    ],
    [group, labs, ranges],
  );

  const first = group.columns[0];

  return (
    <div>
      <div className="strip border-b border-hairline max-md:-mx-4 max-md:px-4">
        <div className="tabs" role="group" aria-label="Benchmark group">
          {groups.map((item) => (
            <button key={item.id} type="button" className="tab" aria-pressed={item.id === group.id} onClick={() => setGroupId(item.id)}>
              {item.label}
              <span className="num text-[0.8125rem] font-normal text-muted">{item.columns.length}</span>
            </button>
          ))}
        </div>
      </div>

      <p className="pt-3 text-ink-2">{group.note} Leaders:</p>
      <ul className="mt-3 grid gap-x-8 sm:grid-cols-2 xl:grid-cols-4" aria-label="Leader on each test">
        {group.columns
          .filter((column) => ranges[column.key])
          .map((column) => (
            <li key={column.key} className="flex items-baseline gap-2 border-b border-hairline py-1.5">
              <span className="min-w-0 flex-1 truncate">
                <Link href={`/benchmarks/${column.key}/`} prefetch={false} className="link font-semibold" title={`${column.title} ${column.scored} models scored.`}>
                  {column.label}
                </Link>{" "}
                <span className="text-ink-2">{ranges[column.key].leader.name}</span>
              </span>
              <span className="font-semibold">{show(ranges[column.key].max, column.unit)}</span>
            </li>
          ))}
      </ul>

      <div className="mt-4 flex flex-wrap items-center gap-2 pb-2">
        <SearchField value={query} onChange={setQuery} placeholder="Find a model" label="Find a model" className="flex-1 md:max-w-64" />
        <FilterMenu total={shown.length} label="Lab" align="right" summary={picked.length === 0 ? null : picked.length === 1 ? brandOf(labs, picked[0]).name : `${picked.length} labs`} onClear={() => setPicked([])}>
          <OptionList options={labOptions} selected={new Set(picked)} onToggle={(id) => setPicked((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]))} />
        </FilterMenu>
        <div className="md:ml-auto">
          <VolumeControl />
        </div>
      </div>
      <SortedTable
        key={group.id}
        label={`${group.label} scores`}
        rows={shown}
        columns={columns}
        defaultSort={{ key: first.key, dir: "desc" }}
        resetKey={`${needle}|${picked.join()}`}
        noun="models"
        tie={byName}
        empty="No scored model matches."
        rowKey={(row) => row.id}
        rowHref={(row) => `${modelHref(row.id)}#benchmarks`}
        mobile={(row) => (
          <Link href={`${modelHref(row.id)}#benchmarks`} prefetch={false} className="block py-3.5">
            <span className="flex items-center gap-3">
              <BrandLogo brand={brandOf(labs, row.lab)} size="md" />
              <span className="min-w-0">
                <span className="block truncate font-medium">{row.name}</span>
                <span className="block truncate text-[0.8125rem] text-muted">
                  {brandOf(labs, row.lab).name}, {formatPrice(row.blended)} blended
                </span>
              </span>
            </span>
            <span className="mt-2.5 flex flex-wrap gap-1.5">
              {group.columns
                .filter((column) => row.scores[column.key] !== undefined)
                .map((column) => (
                  <span key={column.key} className="mr-2">
                    <span className="text-muted">{column.label}</span>{" "}
                    <span>{show(row.scores[column.key], column.unit)}</span>
                  </span>
                ))}
            </span>
          </Link>
        )}
      />
    </div>
  );
}
