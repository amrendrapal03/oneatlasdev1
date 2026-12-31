"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { Score } from "@/components/score";
import { SortedTable, type Column } from "@/components/data-table";
import { FilterMenu, OptionList, SearchField, type Option } from "@/components/filter-menu";
import { Bill, brandOf, Flag, ModalityList, ModelName, Price, Text, Tokens, Weights } from "@/components/model-cells";
import { cn } from "@/lib/cn";
import { blendedPrice, formatDate, formatPrice, formatTokens, modelHref } from "@/lib/format";
import { VolumeControl } from "@/components/volume-control";
import type { Brand } from "@/lib/types";
import { TESTS } from "@/lib/verdict";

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
  winRate?: number | null;
  outputLimit: number | null;
  reads: string[];
  reasoning: boolean | null;
  tools: boolean | null;
  json: boolean | null;
  intelligence: number | null;
  tests: number;
};

const MUSTS = [
  { id: "open", label: "Open weights", test: (row: RankRow) => row.openWeights === true },
  { id: "reasoning", label: "Reasoning", test: (row: RankRow) => row.reasoning === true },
  { id: "tools", label: "Tool calling", test: (row: RankRow) => row.tools === true },
  { id: "json", label: "Structured output", test: (row: RankRow) => row.json === true },
  { id: "vision", label: "Reads images", test: (row: RankRow) => row.reads.includes("image") },
  { id: "long", label: "1M context", test: (row: RankRow) => (row.context ?? 0) >= 1_000_000 },
  { id: "supply", label: "10 or more providers", test: (row: RankRow) => row.providerCount >= 10 },
];

const CAPS = [
  { id: "0.5", label: "Up to $0.50 blended", max: 0.5 },
  { id: "2", label: "Up to $2 blended", max: 2 },
  { id: "5", label: "Up to $5 blended", max: 5 },
];

const flag = (value: boolean | null) => (value === null ? null : value ? 1 : 0);

const byRank = (a: RankRow, b: RankRow) => a.rank - b.rank;

export function RankBoard({
  rows: initialEvery,
  totalCount,
  allRowsUrl,
  labs,
  metric,
  best,
  elo = false,
  ascending = false,
  winRate = false,
  hash,
  testedFirst = false,
}: {
  rows: RankRow[];
  /** Total rows on the board when `rows` only includes tested rows initially. */
  totalCount?: number;
  /** Optional static JSON endpoint to lazy-load all rows when switching to All. */
  allRowsUrl?: string;
  labs: Record<string, Brand>;
  metric: string;
  /** Best known score, when the metric is one. */
  best?: number;
  elo?: boolean;
  ascending?: boolean;
  winRate?: boolean;
  /** Section of the model page that explains this score. */
  hash?: string;
  /** Open on models with a published score, and offer the rest. */
  testedFirst?: boolean;
}) {
  const [every, setEvery] = useState<RankRow[]>(initialEvery);
  const [loadingAll, setLoadingAll] = useState(false);
  const loadedAll = useRef(!allRowsUrl);
  const [all, setAll] = useState(!testedFirst);

  useEffect(() => {
    if (!all || !allRowsUrl || loadedAll.current) return;
    let cancelled = false;
    setLoadingAll(true);
    fetch(allRowsUrl)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((data: RankRow[]) => {
        if (cancelled) return;
        loadedAll.current = true;
        setEvery(data);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingAll(false);
      });
    return () => {
      cancelled = true;
    };
  }, [all, allRowsUrl]);
  // Places are counted within the list on screen, so the first row is always number one.
  const rows = useMemo(() => {
    if (all) return every;
    let place = 0;
    let last: number | null = null;
    return every
      .filter((row) => row.tests > 0)
      .map((row, index) => {
        if (row.value !== last) place = index + 1;
        last = row.value;
        return { ...row, rank: place };
      });
  }, [all, every]);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [musts, setMusts] = useState<string[]>([]);
  const [cap, setCap] = useState("");
  const needle = query.trim().toLowerCase();

  const labOptions = useMemo<Option[]>(() => {
    const counts = new Map<string, number>();
    for (const row of rows) counts.set(row.lab, (counts.get(row.lab) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([id, count]) => ({ id, count, label: brandOf(labs, id).name, brand: brandOf(labs, id) }));
  }, [labs, rows]);

  const pass = useMemo(
    () => (chosen: string[], price: string) => {
      const tests = MUSTS.filter((item) => chosen.includes(item.id));
      const max = CAPS.find((item) => item.id === price)?.max;
      return rows.filter((row) => {
        if (picked.length && !picked.includes(row.lab)) return false;
        if (!tests.every((item) => item.test(row))) return false;
        if (max !== undefined && !((blendedPrice(row.input, row.output) ?? Infinity) <= max)) return false;
        return !needle || `${row.name} ${row.id} ${brandOf(labs, row.lab).name}`.toLowerCase().includes(needle);
      });
    },
    [labs, needle, picked, rows],
  );
  const shown = useMemo(() => pass(musts, cap), [cap, musts, pass]);

  const low = useMemo(() => Math.min(...rows.map((row) => row.value)), [rows]);

  const columns = useMemo<Column<RankRow>[]>(() => {
    const list: (Column<RankRow> | null)[] = [
      {
        key: "name",
        label: "Model",
        width: 286,
        first: "asc",
        sort: (row) => row.name.toLowerCase(),
        cell: (row) => (
          <span className="flex min-w-0 items-center gap-2">
            <span className={cn("w-9 shrink-0 text-right text-muted")}>{row.rank}</span>
            <ModelName id={row.id} name={row.name} lab={brandOf(labs, row.lab)} hash={hash} note="" />
          </span>
        ),
      },
      {
        key: "value",
        label: metric,
        width: best === undefined ? 108 : 78,
        align: best === undefined ? "right" : "center",
        first: ascending ? "asc" : "desc",
        sort: (row) => row.value,
        cell: (row) =>
          best !== undefined ? (
            <span className="heat" style={{ background: `color-mix(in srgb, var(--primary) ${Math.round(3 + ((row.value - low) / (best - low || 1)) ** 2.2 * 30)}%, var(--surface))` }}>
              <Score value={row.value} elo={elo} top={row.value === best} />
            </span>
          ) : (
            <span className="font-semibold">{row.display}</span>
          ),
      },
      best !== undefined ? { key: "behind", label: "To leader", hint: elo ? "Elo points behind the leader" : "Share of the leader’s score", width: 86, align: "right", sort: (row) => row.value, cell: (row) => <Text value={row.value === best ? "Leader" : elo ? `−${Math.round(best - row.value)}` : `${Math.round((row.value / best) * 100)}%`} quiet /> } : metric === "Points per $" ? null : { key: "intelligence", label: "Intelligence", hint: "Intelligence Index", width: 98, align: "right", sort: (row) => row.intelligence, cell: (row) => <Score value={row.intelligence} /> },
      { key: "bill", label: "Cost a month", hint: "At your monthly tokens, 3 parts input to 1 part output", width: 108, align: "right", first: "asc", sort: (row) => blendedPrice(row.input, row.output), cell: (row) => <Bill input={row.input} output={row.output} /> },
      winRate ? { key: "winRate", label: "Win rate", width: 80, align: "right", sort: (row) => row.winRate ?? null, cell: (row) => <Text value={row.winRate == null ? "—" : `${row.winRate.toFixed(1)}%`} /> } : null,
      metric === "Context" ? null : { key: "context", label: "Context", width: 80, align: "right", sort: (row) => row.context, cell: (row) => <Tokens value={row.context} /> },
      { key: "outputLimit", label: "Max output", width: 98, align: "right", sort: (row) => row.outputLimit, cell: (row) => <Tokens value={row.outputLimit} /> },
      { key: "reads", label: "Reads", hint: "What it accepts", width: 122, sort: (row) => row.reads.length, cell: (row) => <ModalityList list={row.reads} /> },
      { key: "tools", label: "Tools", hint: "Tool calling", width: 62, align: "center", sort: (row) => flag(row.tools), cell: (row) => <Flag value={row.tools} label="Tool calling" /> },
      { key: "weights", label: "Weights", width: 78, sort: (row) => flag(row.openWeights), cell: (row) => <Weights open={row.openWeights} /> },
      metric === "Providers" ? null : { key: "providers", label: "Providers", width: 86, align: "right", sort: (row) => row.providerCount, cell: (row) => <Text value={String(row.providerCount)} /> },
      metric === "Released" ? null : { key: "released", label: "Released", width: 108, align: "right", sort: (row) => row.releaseDate, cell: (row) => <Text value={formatDate(row.releaseDate)} quiet /> },
      { key: "input", label: "Input", hint: "USD per 1M tokens", width: 76, align: "right", first: "asc", sort: (row) => row.input, cell: (row) => <Price value={row.input} /> },
      { key: "output", label: "Output", hint: "USD per 1M tokens", width: 80, align: "right", first: "asc", sort: (row) => row.output, cell: (row) => <Price value={row.output} /> },
      { key: "reasoning", label: "Reasoning", width: 90, align: "center", sort: (row) => flag(row.reasoning), cell: (row) => <Flag value={row.reasoning} label="Reasoning" /> },
      { key: "json", label: "JSON", hint: "Structured output", width: 62, align: "center", sort: (row) => flag(row.json), cell: (row) => <Flag value={row.json} label="Structured output" /> },
      { key: "tests", label: "Tested on", hint: `Published results, out of ${TESTS} tests`, width: 92, align: "right", sort: (row) => row.tests, cell: (row) => <Text value={row.tests ? `${row.tests} of ${TESTS}` : "—"} quiet /> },
    ];
    return list.filter((column): column is Column<RankRow> => column !== null);
  }, [ascending, best, elo, hash, labs, low, metric, winRate]);

  return (
    <div>
      {testedFirst ? (
        <div className="tabs mb-3 border-b border-line" role="group" aria-label="Which models">
          <button type="button" className="tab" aria-pressed={!all} onClick={() => setAll(false)}>
            {every.filter((row) => row.tests > 0).length.toLocaleString("en-US")} tested
          </button>
          <button type="button" className="tab" aria-pressed={all} onClick={() => setAll(true)}>
            All {(totalCount ?? every.length).toLocaleString("en-US")}
            {loadingAll ? "…" : ""}
          </button>
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-2 pb-2">
        <SearchField value={query} onChange={setQuery} placeholder="Find a model" label="Find a model on this board" className="flex-1 md:max-w-64" />
        <FilterMenu total={shown.length} label="Lab" align="right" summary={picked.length === 0 ? null : picked.length === 1 ? brandOf(labs, picked[0]).name : `${picked.length} labs`} onClear={() => setPicked([])}>
          <OptionList options={labOptions} selected={new Set(picked)} onToggle={(id) => setPicked((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]))} />
        </FilterMenu>
        <FilterMenu total={shown.length} label="Must have" summary={musts.length === 0 ? null : musts.length === 1 ? MUSTS.find((item) => item.id === musts[0])?.label : `${musts.length} requirements`} onClear={() => setMusts([])}>
          {() => <OptionList options={MUSTS.map(({ id, label }) => ({ id, label, count: pass(musts.includes(id) ? musts : [...musts, id], cap).length }))} selected={new Set(musts)} onToggle={(id) => setMusts((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]))} />}
        </FilterMenu>
        <FilterMenu total={shown.length} label="Price" summary={CAPS.find((item) => item.id === cap)?.label} onClear={() => setCap("")}>
          {() => <OptionList single options={CAPS.map(({ id, label }) => ({ id, label, count: pass(musts, id).length }))} selected={new Set([cap])} onToggle={(id) => setCap((value) => (value === id ? "" : id))} />}
        </FilterMenu>
        <div className="md:ml-auto">
          <VolumeControl />
        </div>
      </div>
      <SortedTable
        label={`Models ranked by ${metric}`}
        rows={shown}
        columns={columns}
        defaultSort={{ key: "value", dir: ascending ? "asc" : "desc" }}
        resetKey={`${needle}|${picked.join()}|${musts.join()}|${cap}|${all}`}
        noun="models"
        tie={byRank}
        empty="No model on this board matches."
        rowKey={(row) => row.id}
        rowHref={(row) => `${modelHref(row.id)}${hash ?? ""}`}
        mobile={(row) => (
          <Link href={`${modelHref(row.id)}${hash ?? ""}`} prefetch={false} className="flex items-center gap-3 py-3">
            <span className={cn("num w-7 text-right", row.rank <= 3 ? "font-medium" : "text-muted")}>{row.rank}</span>
            <BrandLogo brand={brandOf(labs, row.lab)} size="md" />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{row.name}</span>
              <span className="num block truncate text-[0.8125rem] text-muted">
                {formatPrice(row.input)} in, {formatPrice(row.output)} out, {formatTokens(row.context)}
              </span>
            </span>
            {best !== undefined ? <Score value={row.value} elo={elo} /> : <span className="num font-semibold">{row.display}</span>}
          </Link>
        )}
      />
    </div>
  );
}
