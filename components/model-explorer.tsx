"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "@/components/link";
import { BrandLogo } from "@/components/brand-logo";
import { Choose } from "@/components/choose";
import { CompareToggle } from "@/components/compare-tray";
import { DataTable, Empty, nextSort, Pager, sortRows, usePager, type Column, type Sort } from "@/components/data-table";
import { FilterMenu, OptionList, SearchField, type Option } from "@/components/filter-menu";
import { Bill, brandOf, Flag, ModalityList, ModelName, Price, ProviderLink, ProviderStack, Text, Tokens, Weights } from "@/components/model-cells";
import { Score } from "@/components/score";
import { VolumeControl } from "@/components/volume-control";
import { DOMAIN_BENCHMARKS } from "@/lib/benchmarks";
import { blendedPrice, formatBill, formatDate, formatMonth, formatPrice, formatTokens, modelHref, monthlyBill, typeLabel } from "@/lib/format";
import type { Brand, ModelRow } from "@/lib/types";
import { unpackRows, type Packed } from "@/lib/pack";
import { ALL_URL, load, TESTED_URL, warm } from "@/lib/remote";
import type { TableFile } from "@/lib/table-file";
import { TESTS } from "@/lib/verdict";
import { useVolume } from "@/lib/workload";

const NEW_WINDOW_DAYS = 21;

const VIEWS = [
  { id: "overview", label: "Overview", note: "The numbers most people decide on." },
  { id: "quality", label: "Quality", note: `All ${TESTS} test scores. More results mean firmer evidence.` },
  { id: "cost", label: "Cost", note: "Every price per 1M tokens, delayed batch jobs, and what the cheapest and dearest providers charge." },
  { id: "build", label: "Build", note: "Limits, inputs, and the features your code depends on." },
  { id: "risk", label: "Risk", note: "How easy it is to switch provider, self-host, or get caught by a retirement." },
  { id: "all", label: "All columns", note: "The full record." },
] as const;
type View = (typeof VIEWS)[number]["id"];

/** Names used in links shared before the views were regrouped. */
const OLD_VIEWS: Record<string, View> = { pricing: "cost", capabilities: "build", benchmarks: "quality", limits: "build" };

const VIEW_COLUMNS: Record<Exclude<View, "all">, string[]> = {
  overview: ["model", "intelligence", "bill", "input", "output", "context", "outputLimit", "takes", "reasoning", "tools", "json", "weights", "providers", "released"],
  quality: ["model", "tests", "intelligence", "coding", "arena", ...DOMAIN_BENCHMARKS.map((bench) => bench.key), "bill"],
  cost: ["model", "bill", "value", "input", "output", "cacheRead", "cacheWrite", "batch", "lowest", "lowestAt", "highest", "webSearch", "audioIn", "audioOut"],
  build: ["model", "context", "inputLimit", "outputLimit", "takes", "returns", "reasoning", "effort", "tools", "json", "temperature", "files", "knowledge", "tokenizer", "type"],
  risk: ["model", "weights", "license", "download", "providers", "priced", "spread", "status", "retires", "moderated", "released", "updated", "knowledge"],
};

const daysBefore = (asOf: string, days: number) => new Date(Date.parse(asOf) - days * 86_400_000).toISOString().slice(0, 10);

const FEATURES = [
  { id: "reasoning", label: "Reasoning", test: (row: ModelRow) => row.reasoning === true },
  { id: "tools", label: "Tool calling", test: (row: ModelRow) => row.toolCall === true },
  { id: "structured", label: "Structured output", test: (row: ModelRow) => row.structuredOutput === true },
  { id: "vision", label: "Reads images", test: (row: ModelRow) => row.input.includes("image") },
  { id: "pdf", label: "Reads PDFs", test: (row: ModelRow) => row.input.includes("pdf") },
  { id: "audio", label: "Hears audio", test: (row: ModelRow) => row.input.includes("audio") },
  { id: "video", label: "Watches video", test: (row: ModelRow) => row.input.includes("video") },
  { id: "files", label: "File attachments", test: (row: ModelRow) => row.attachment === true },
  { id: "temperature", label: "Temperature control", test: (row: ModelRow) => row.temperature === true },
  { id: "effort", label: "Adjustable effort", test: (row: ModelRow) => Boolean(row.facts.effort) },
  { id: "caching", label: "Cached input price", test: (row: ModelRow) => row.cost.cacheRead !== null },
  { id: "batch", label: "Batch price", test: (row: ModelRow) => Boolean(row.facts.batch) },
  { id: "open", label: "Open weights", test: (row: ModelRow) => row.openWeights === true },
];

const PRICES = [
  { id: "free", label: "Free", test: (row: ModelRow) => row.cost.input === 0 && row.cost.output === 0 },
  { id: "0.5", label: "Up to $0.50 input", test: (row: ModelRow) => row.cost.input !== null && row.cost.input <= 0.5 },
  { id: "2", label: "Up to $2 input", test: (row: ModelRow) => row.cost.input !== null && row.cost.input <= 2 },
  { id: "5", label: "Up to $5 input", test: (row: ModelRow) => row.cost.input !== null && row.cost.input <= 5 },
];

const CONTEXTS = [
  { id: "128", label: "128K or more", test: (row: ModelRow) => (row.context ?? 0) >= 128_000 },
  { id: "200", label: "200K or more", test: (row: ModelRow) => (row.context ?? 0) >= 200_000 },
  { id: "1000", label: "1M or more", test: (row: ModelRow) => (row.context ?? 0) >= 1_000_000 },
];

const OUTPUTS = [
  { id: "32", label: "32K or more", test: (row: ModelRow) => (row.outputLimit ?? 0) >= 32_000 },
  { id: "64", label: "64K or more", test: (row: ModelRow) => (row.outputLimit ?? 0) >= 64_000 },
  { id: "128", label: "128K or more", test: (row: ModelRow) => (row.outputLimit ?? 0) >= 128_000 },
];

const SUPPLY = [
  { id: "3", label: "3 or more providers", test: (row: ModelRow) => row.providerCount >= 3 },
  { id: "10", label: "10 or more providers", test: (row: ModelRow) => row.providerCount >= 10 },
  { id: "30", label: "30 or more providers", test: (row: ModelRow) => row.providerCount >= 30 },
];

const AGES = [
  { id: "30", label: "Last 30 days" },
  { id: "90", label: "Last 90 days" },
  { id: "180", label: "Last 6 months" },
  { id: "365", label: "Last 12 months" },
];

const HIDES = [
  { id: "deprecated", label: "Hide deprecated models", test: (row: ModelRow) => row.status !== "deprecated" },
  {
    id: "uncensored",
    label: "Hide uncensored variants",
    test: (row: ModelRow) => !/(abliterated|uncensored|obliterat)/i.test(`${row.name} ${row.id} ${row.lab}`),
  },
];

type Scope = "tested" | "all";
type Filters = { q: string; type: string; labs: string[]; providers: string[]; has: string[]; price: string; context: string; hide: string[]; output: string; supply: string; age: string };

const BLANK: Filters = { q: "", type: "", labs: [], providers: [], has: [], price: "", context: "", hide: ["uncensored"], output: "", supply: "", age: "" };
const DEFAULT_SORT: Sort = { key: "intelligence", dir: "desc" };

const flip = (list: string[], id: string) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]);
const flag = (value: boolean | null) => (value === null ? null : value ? 1 : 0);
const byReach = (a: ModelRow, b: ModelRow) => b.providerCount - a.providerCount || a.name.localeCompare(b.name);

const valueOf = (row: ModelRow) => {
  const blended = blendedPrice(row.cost.input, row.cost.output);
  return row.intelligence !== null && blended ? row.intelligence / blended : null;
};
const ratio = (value: number | null) => (value === null ? "—" : value >= 10 ? Math.round(value).toLocaleString("en-US") : value.toFixed(1));
const effortText = (row: ModelRow) => {
  const levels = (row.facts.effort ?? []).find((item) => item.startsWith("Effort: "));
  return levels ? levels.slice(8) : (row.facts.effort ?? []).join(", ");
};

type Best = { intelligence: number; coding: number; arena: number };

function buildColumns(labs: Record<string, Brand>, providers: Record<string, Brand>, newSince: string, best: Best): Column<ModelRow>[] {
  const price = (key: string, label: string, hint: string, pick: (row: ModelRow) => number | null): Column<ModelRow> => ({
    key,
    label,
    hint: `${hint}, USD per 1M tokens`,
    width: 70,
    align: "right",
    first: "asc",
    sort: pick,
    cell: (row) => <Price value={pick(row)} />,
  });
  const tokens = (key: string, label: string, hint: string, pick: (row: ModelRow) => number | null): Column<ModelRow> => ({
    key,
    label,
    hint,
    width: 74,
    align: "right",
    sort: pick,
    cell: (row) => <Tokens value={pick(row)} />,
  });
  const support = (key: string, label: string, hint: string, pick: (row: ModelRow) => boolean | null): Column<ModelRow> => ({
    key,
    label,
    hint,
    width: Math.max(54, label.length * 6.5 + 22),
    align: "center",
    sort: (row) => flag(pick(row)),
    cell: (row) => <Flag value={pick(row)} label={hint} />,
  });
  const score = (key: keyof Best, label: string, hint: string, pick: (row: ModelRow) => number | null): Column<ModelRow> => ({
    key,
    label,
    hint,
    width: Math.max(82, label.length * 6.5 + 22),
    align: "right",
    sort: pick,
    cell: (row) => <Score value={pick(row)} elo={key === "arena"} top={pick(row) === best[key]} />,
  });

  const domain = (key: string, label: string, hint: string): Column<ModelRow> => ({
    key,
    label,
    hint,
    width: Math.max(84, label.length * 7.5 + 34),
    align: "right",
    sort: (row) => row.facts.domains?.[key] ?? null,
    cell: (row) => <Score value={row.facts.domains?.[key]} />,
  });

  return [
    {
      key: "model",
      label: "Model",
      width: 232,
      first: "asc",
      sort: (row) => row.name.toLowerCase(),
      cell: (row) => <ModelName id={row.id} name={row.name} lab={brandOf(labs, row.lab)} isNew={Boolean(row.releaseDate && row.releaseDate >= newSince)} />,
    },
    score("intelligence", "Intelligence", "Intelligence Index", (row) => row.intelligence),
    score("coding", "Coding", "Coding Agent Index", (row) => row.coding),
    score("arena", "Design", "Average Design Arena Elo", (row) => row.arenaElo),
    ...DOMAIN_BENCHMARKS.map((bench) => domain(bench.key, bench.short, bench.description)),
    { key: "tests", label: "Tested on", hint: `Published results, out of ${TESTS} tests`, width: 98, align: "right", sort: (row) => row.facts.tests || null, cell: (row) => (row.facts.tests ? <Text value={`${row.facts.tests} of ${TESTS}`} quiet /> : <Text value="—" />) },
    {
      key: "bill",
      label: "Cost a month",
      hint: "At your monthly tokens, 3 parts input to 1 part output",
      width: 104,
      align: "right",
      first: "asc",
      sort: (row) => blendedPrice(row.cost.input, row.cost.output),
      cell: (row) => <Bill input={row.cost.input} output={row.cost.output} />,
    },
    price("input", "Input", "Input", (row) => row.cost.input),
    price("output", "Output", "Output", (row) => row.cost.output),
    { key: "value", label: "Points per $", hint: "Intelligence points per dollar of blended price", width: 108, align: "right", sort: valueOf, cell: (row) => <Text value={ratio(valueOf(row))} /> },
    { ...price("lowest", "Lowest input", "Input price at the cheapest provider, free tiers left out", (row) => row.facts.low?.input ?? null), width: 104 },
    { ...price("lowestAny", "Lowest listed", "Lowest listed input price, free tiers included", (row) => row.lowestInput), width: 108 },
    { key: "lowestAt", label: "Cheapest provider", hint: "Lowest standard price, 3 parts input to 1 part output. Check limits and terms before you buy.", width: 170, first: "asc", sort: (row) => row.facts.low?.blended ?? null, cell: (row) => (row.facts.low ? <ProviderLink brand={providers[row.facts.low.provider] ?? { id: row.facts.low.provider, name: row.facts.low.provider, logo: false, unlisted: true }} className="truncate text-ink-2" /> : <Text value="—" />) },
    { ...price("highest", "Highest input", "Highest standard input price at any provider", (row) => row.facts.high?.input ?? null), width: 116 },
    { ...price("batch", "Batch input", "Input price for delayed batch jobs", (row) => row.facts.batch?.input ?? null), width: 106 },
    { key: "webSearch", label: "Web search", hint: "Per search, in USD", width: 104, align: "right", first: "asc", sort: (row) => row.facts.webSearch ?? null, cell: (row) => <Text value={row.facts.webSearch ? `$${row.facts.webSearch}` : "—"} /> },
    { ...price("cacheRead", "Cache read", "Cached input read", (row) => row.cost.cacheRead), width: 104 },
    { ...price("cacheWrite", "Cache write", "Cache write", (row) => row.cost.cacheWrite), width: 108 },
    { ...price("reasoningPrice", "Reasoning", "Reasoning tokens", (row) => row.cost.reasoning), width: 104 },
    { ...price("audioIn", "Audio in", "Audio input", (row) => row.cost.inputAudio), width: 92 },
    { ...price("audioOut", "Audio out", "Audio output", (row) => row.cost.outputAudio), width: 98 },
    tokens("context", "Context", "Context window, tokens", (row) => row.context),
    { ...tokens("inputLimit", "Max input", "Maximum input tokens", (row) => row.inputLimit), width: 94 },
    { ...tokens("outputLimit", "Max output", "Maximum output tokens", (row) => row.outputLimit), width: 91 },
    { key: "type", label: "Type", width: 116, first: "asc", sort: (row) => typeLabel(row.type), cell: (row) => <Text value={typeLabel(row.type)} /> },
    { key: "takes", label: "Reads", hint: "What it accepts", width: 118, sort: (row) => row.input.length, cell: (row) => <ModalityList list={row.input} /> },
    { key: "returns", label: "Returns", hint: "What it produces", width: 100, sort: (row) => row.output.length, cell: (row) => <ModalityList list={row.output} /> },
    support("reasoning", "Reasoning", "Reasoning", (row) => row.reasoning),
    support("tools", "Tools", "Tool calling", (row) => row.toolCall),
    support("json", "JSON", "Structured output", (row) => row.structuredOutput),
    { ...support("temperature", "Temperature", "Temperature control", (row) => row.temperature), width: 112 },
    support("files", "Files", "File attachments", (row) => row.attachment),
    { key: "effort", label: "Effort levels", hint: "How much thinking you can ask for", width: 190, sort: (row) => effortText(row).length || null, cell: (row) => <Text value={effortText(row) || "—"} quiet /> },
    { key: "tokenizer", label: "Tokenizer", width: 110, first: "asc", sort: (row) => row.facts.tokenizer ?? null, cell: (row) => <Text value={row.facts.tokenizer ?? "—"} quiet /> },
    { key: "download", label: "Download", hint: "Weights on Hugging Face", width: 110, sort: (row) => (row.facts.huggingFace ? 1 : null), cell: (row) => (row.facts.huggingFace ? <a href={`https://huggingface.co/${row.facts.huggingFace}`} target="_blank" rel="noopener noreferrer" className="link">Hugging Face</a> : <Text value="—" />) },
    { key: "license", label: "License", hint: "Terms for using the weights", width: 150, first: "asc", sort: (row) => row.facts.license ?? null, cell: (row) => <Text value={row.facts.license ?? "—"} quiet /> },
    { key: "priced", label: "With a price", hint: "Providers that publish a price", width: 108, align: "right", sort: (row) => row.facts.priced ?? null, cell: (row) => <Text value={row.facts.priced ? String(row.facts.priced) : "—"} /> },
    { key: "spread", label: "Price range", hint: "Cheapest to dearest standard price, blended per 1M tokens", width: 148, align: "right", sort: (row) => (row.facts.low && row.facts.high ? row.facts.high.blended / row.facts.low.blended : null), cell: (row) => <Text value={row.facts.low && row.facts.high ? `${formatPrice(row.facts.low.blended)} to ${formatPrice(row.facts.high.blended)}` : "—"} /> },
    { key: "retires", label: "Retires", hint: "Published end date", width: 116, first: "asc", sort: (row) => row.facts.retires ?? null, cell: (row) => <Text value={formatDate(row.facts.retires ?? null)} /> },
    support("moderated", "Moderated", "Provider filters requests", (row) => row.facts.moderated ?? null),
    { key: "weights", label: "Weights", width: 72, sort: (row) => flag(row.openWeights), cell: (row) => <Weights open={row.openWeights} /> },
    { key: "providers", label: "Providers", hint: "APIs serving this model", width: 94, sort: (row) => row.providerCount, cell: (row) => <ProviderStack ids={row.providers.slice(0, 2)} count={row.providerCount} map={providers} /> },
    { key: "knowledge", label: "Knowledge", hint: "Training data cutoff", width: 108, sort: (row) => row.knowledge, cell: (row) => <Text value={formatMonth(row.knowledge)} quiet /> },
    { key: "released", label: "Released", width: 110, sort: (row) => row.releaseDate, cell: (row) => <Text value={formatDate(row.releaseDate)} quiet /> },
    { key: "updated", label: "Updated", width: 116, sort: (row) => row.lastUpdated, cell: (row) => <Text value={formatDate(row.lastUpdated)} quiet /> },
    { key: "status", label: "Status", width: 108, sort: (row) => row.status ?? "active", cell: (row) => <span className="capitalize text-ink-2">{row.status === "deprecated" ? "Deprecated" : (row.status ?? "Active")}</span> },
    { key: "family", label: "Family", width: 150, first: "asc", sort: (row) => row.family, cell: (row) => <Text value={row.family ?? "—"} quiet /> },
    { key: "id", label: "Model ID", width: 280, first: "asc", sort: (row) => row.id, cell: (row) => <span className="code truncate text-ink-2" title={row.id}>{row.id}</span> },
  ];
}

const SORT_CHOICES: { label: string; sort: Sort }[] = [
  { label: "Highest intelligence", sort: { key: "intelligence", dir: "desc" } },
  { label: "Most providers", sort: { key: "providers", dir: "desc" } },
  { label: "Lowest cost", sort: { key: "bill", dir: "asc" } },
  { label: "Longest context", sort: { key: "context", dir: "desc" } },
  { label: "Newest", sort: { key: "released", dir: "desc" } },
  { label: "Recently updated", sort: { key: "updated", dir: "desc" } },
  { label: "Name, A to Z", sort: { key: "model", dir: "asc" } },
];

/** What the page knows about rows it has not been sent yet. */
export type Later = {
  /** Models with a published score, and models in all. */
  tested: number;
  all: number;
  /** Rows the untouched table holds, across all its pages. */
  start: number;
};

const names = (packed: Packed<Brand>) => Object.fromEntries(unpackRows(packed).map((brand) => [brand.id, brand]));

export function ModelExplorer({
  first,
  later = null,
  lockedLab,
  asOf,
  defaultScope = "tested",
  best: known,
}: {
  /** The rows to draw at once: all of them, or the first page when `later` is set. */
  first: TableFile;
  later?: Later | null;
  lockedLab?: string;
  /** Snapshot day (YYYY-MM-DD); models released in the preceding weeks are marked new. */
  asOf: string;
  /** Which models show first: those with a published score, or everything. */
  defaultScope?: Scope;
  /** Best scores across the whole catalog, when `first` is only part of it. */
  best?: Best;
}) {
  const [file, setFile] = useState<TableFile>(first);
  /** How much of the catalog is here: the first page, the tested models, or everything. */
  const [have, setHave] = useState<"page" | "tested" | "all">(later ? "page" : "all");
  const rows = useMemo(() => unpackRows(file.rows), [file]);
  const labs = useMemo(() => names(file.labs), [file]);
  const providers = useMemo(() => names(file.providers), [file]);
  const volume = useVolume();
  const [scope, setScope] = useState<Scope>(defaultScope);
  const [filters, setFilters] = useState<Filters>(BLANK);
  const [sort, setSort] = useState<Sort>(DEFAULT_SORT);
  const [view, setView] = useState<View>("overview");
  const [ready, setReady] = useState(false);
  /** The full catalog was asked for by the address, and is on its way. */
  const [scopeWanted, setScopeWanted] = useState<Scope | null>(null);
  const patch = (next: Partial<Filters>) => setFilters((current) => ({ ...current, ...next }));

  /** Brings in the rows a view needs, then runs `then`. At once when they are already here. */
  function withRows(want: Scope, then: () => void) {
    if (have === "all" || (want === "tested" && have === "tested")) return then();
    load<TableFile>(want === "all" ? ALL_URL : TESTED_URL).then((next) => {
      setFile(next);
      setHave(want);
      then();
    }, then);
  }

  // The rest of the tested models follow as soon as the page is on screen.
  useEffect(() => {
    if (have !== "page") return;
    let live = true;
    load<TableFile>(TESTED_URL).then(
      (next) => {
        if (!live) return;
        setFile(next);
        setHave("tested");
      },
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [have]);

  // The page is static, so filters in the address are applied once it is in the browser.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const list = (key: string) => (params.get(key) ?? "").split(",").filter(Boolean);
    if (params.size) {
      /* eslint-disable react-hooks/set-state-in-effect */
      setFilters({
        q: params.get("q") ?? "",
        type: params.get("type") ?? "",
        labs: list("lab"),
        providers: list("provider"),
        has: list("has"),
        price: params.get("price") ?? "",
        context: params.get("context") ?? "",
        hide: params.has("hide") ? list("hide") : BLANK.hide,
        output: params.get("output") ?? "",
        supply: params.get("supply") ?? "",
        age: params.get("age") ?? "",
      });
      const [key, dir] = (params.get("sort") ?? "").split(".");
      if (key) setSort({ key, dir: dir === "asc" ? "asc" : "desc" });
      const asView = params.get("view") ?? "";
      const wanted = VIEWS.find((item) => item.id === (OLD_VIEWS[asView] ?? asView));
      if (wanted) setView(wanted.id);
      const asked = params.get("show");
      const next = asked === "tested" || asked === "all" ? asked : defaultScope;
      if (next === "all" && later) {
        setScopeWanted("all");
      } else setScope(next);
    }
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [defaultScope, later]);

  useEffect(() => {
    if (scopeWanted === null) return;
    let live = true;
    load<TableFile>(ALL_URL).then(
      (next) => {
        if (!live) return;
        setFile(next);
        setHave("all");
        setScope(scopeWanted);
        setScopeWanted(null);
      },
      () => live && setScopeWanted(null),
    );
    return () => {
      live = false;
    };
  }, [scopeWanted]);

  useEffect(() => {
    if (!ready || scopeWanted !== null) return;
    const params = new URLSearchParams();
    if (scope !== defaultScope) params.set("show", scope);
    if (filters.q.trim()) params.set("q", filters.q.trim());
    if (filters.type) params.set("type", filters.type);
    if (filters.labs.length) params.set("lab", filters.labs.join(","));
    if (filters.providers.length) params.set("provider", filters.providers.join(","));
    if (filters.has.length) params.set("has", filters.has.join(","));
    if (filters.price) params.set("price", filters.price);
    if (filters.context) params.set("context", filters.context);
    if (filters.output) params.set("output", filters.output);
    if (filters.supply) params.set("supply", filters.supply);
    if (filters.age) params.set("age", filters.age);
    if (filters.hide.join() !== BLANK.hide.join()) params.set("hide", filters.hide.join(","));
    if (sort.key !== DEFAULT_SORT.key || sort.dir !== DEFAULT_SORT.dir) params.set("sort", `${sort.key}.${sort.dir}`);
    if (view !== "overview") params.set("view", view);
    const query = params.toString().replaceAll("%2C", ",");
    const next = `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`;
    if (next !== `${window.location.pathname}${window.location.search}${window.location.hash}`) window.history.replaceState(window.history.state, "", next);
  }, [defaultScope, filters, ready, scope, scopeWanted, sort, view]);

  const best = useMemo<Best>(() => {
    const top = (pick: (row: ModelRow) => number | null) => Math.max(1, ...rows.map((row) => pick(row) ?? 0));
    const own: Best = { intelligence: top((row) => row.intelligence), coding: top((row) => row.coding), arena: top((row) => row.arenaElo) };
    return known ?? own;
  }, [known, rows]);
  const newSince = useMemo(() => daysBefore(asOf, NEW_WINDOW_DAYS), [asOf]);
  const columns = useMemo(() => buildColumns(labs, providers, newSince, best), [best, labs, newSince, providers]);
  const visible = useMemo(() => {
    if (view === "all") return columns;
    const order = VIEW_COLUMNS[view];
    return order.map((key) => columns.find((column) => column.key === key)).filter((column): column is Column<ModelRow> => Boolean(column));
  }, [columns, view]);

  const pool = useMemo(() => (scope === "tested" ? rows.filter((row) => row.tested) : rows), [rows, scope]);
  const tested = useMemo(() => later?.tested ?? rows.filter((row) => row.tested).length, [later, rows]);
  const everything = later?.all ?? rows.length;
  /** Only the first page is here, so choices wait a moment rather than being applied to part of the list. */
  const partial = have === "page";
  const types = useMemo(() => countBy(pool, (row) => [typeLabel(row.type)]), [pool]);
  const labOptions = useMemo<Option[]>(() => countBy(pool, (row) => [row.lab]).map(([id, count]) => ({ id, count, label: brandOf(labs, id).name, brand: brandOf(labs, id) })), [labs, pool]);
  const providerOptions = useMemo<Option[]>(() => countBy(pool, (row) => row.providers).map(([id, count]) => ({ id, count, label: brandOf(providers, id).name, brand: brandOf(providers, id) })), [pool, providers]);

  const needle = filters.q.trim().toLowerCase();
  const pass = useMemo(() => (choice: Filters) => {
    const labSet = new Set(choice.labs);
    const tests = [
      ...FEATURES.filter((item) => choice.has.includes(item.id)),
      ...PRICES.filter((item) => item.id === choice.price),
      ...CONTEXTS.filter((item) => item.id === choice.context),
      ...OUTPUTS.filter((item) => item.id === choice.output),
      ...SUPPLY.filter((item) => item.id === choice.supply),
      ...HIDES.filter((item) => choice.hide.includes(item.id)),
    ];
    const since = choice.age ? daysBefore(asOf, Number(choice.age)) : "";
    return pool.filter((row) => {
      if (since && (row.releaseDate ?? "") < since) return false;
      if (labSet.size && !labSet.has(row.lab)) return false;
      if (choice.type && typeLabel(row.type) !== choice.type) return false;
      if (choice.providers.length && !choice.providers.some((id) => row.providers.includes(id))) return false;
      if (!tests.every((item) => item.test(row))) return false;
      return !needle || `${row.name} ${row.id} ${brandOf(labs, row.lab).name} ${row.family ?? ""}`.toLowerCase().includes(needle);
    });
  }, [asOf, labs, needle, pool]);
  const matched = useMemo(() => pass(partial ? BLANK : filters), [filters, partial, pass]);
  /** Adds to each choice how many models would be left after picking it. */
  const counted = (options: { id: string; label: string }[], choose: (id: string) => Partial<Filters>): Option[] => options.map(({ id, label }) => ({ id, label, count: pass({ ...filters, ...choose(id) }).length }));

  const sorted = useMemo(() => sortRows(matched, columns, partial ? DEFAULT_SORT : sort, byReach), [columns, matched, partial, sort]);
  const poolSize = partial ? tested : pool.length;
  const total = partial ? (later?.start ?? sorted.length) : sorted.length;
  const anchor = useRef<HTMLDivElement>(null);
  const pager = usePager(total, JSON.stringify([filters, scope, sort]), anchor);
  const pageRows = partial ? sorted : sorted.slice(pager.start, pager.end);
  const dirty = JSON.stringify(filters) !== JSON.stringify(BLANK);

  const chosen = (ids: string[], map: Record<string, Brand>, noun: string) => (ids.length === 0 ? null : ids.length === 1 ? brandOf(map, ids[0]).name : `${ids.length} ${noun}`);
  const sortLabel = SORT_CHOICES.find((item) => item.sort.key === sort.key && item.sort.dir === sort.dir)?.label;

  return (
    <section aria-label="Models" className="wrap">
      <div ref={anchor} className="scroll-mt-14" />
      <div className="flex flex-wrap items-center justify-between gap-x-6 border-b border-line">
        <div className="tabs" role="group" aria-label="Which models">
          <button type="button" className="tab" aria-pressed={scope === "tested"} disabled={tested === 0} onClick={() => (setScope("tested"), patch({ type: "" }))}>
            {tested.toLocaleString("en-US")} tested
          </button>
          <button type="button" className="tab" aria-pressed={scope === "all"} onPointerEnter={() => later && warm(ALL_URL)} onClick={() => withRows("all", () => setScope("all"))}>
            All {everything.toLocaleString("en-US")}
          </button>
        </div>
        <VolumeControl />
      </div>
      {scope === "all" && types.length > 1 ? (
        <span className="mt-3 inline-flex items-center gap-1.5 text-ink-2">
          Type
          <Choose label="Type" value={filters.type} options={[{ value: "", label: "All types" }, ...types.map(([label, count]) => ({ value: label, label: `${label} (${count.toLocaleString("en-US")})` }))]} onChange={(type) => patch({ type })} />
        </span>
      ) : null}

      <div className="flex flex-col gap-2 py-3 md:flex-row md:flex-wrap md:items-center">
        <SearchField value={filters.q} onChange={(q) => patch({ q })} placeholder="Filter by name" label="Filter models by name" className="md:w-64" />
        <div className="strip flex items-center gap-2 max-md:-mx-4 max-md:px-4 md:flex-wrap md:overflow-visible">
          {lockedLab ? null : (
            <FilterMenu total={total} label="Lab" summary={chosen(filters.labs, labs, "labs")} onClear={() => patch({ labs: [] })}>
              <OptionList options={labOptions} selected={new Set(filters.labs)} onToggle={(id) => patch({ labs: flip(filters.labs, id) })} />
            </FilterMenu>
          )}
          <FilterMenu total={total} label="Provider" summary={chosen(filters.providers, providers, "providers")} onClear={() => patch({ providers: [] })}>
            <OptionList options={providerOptions} selected={new Set(filters.providers)} onToggle={(id) => patch({ providers: flip(filters.providers, id) })} />
          </FilterMenu>
          <FilterMenu total={total} label="Abilities" summary={filters.has.length === 1 ? FEATURES.find((item) => item.id === filters.has[0])?.label : filters.has.length ? `${filters.has.length} abilities` : null} onClear={() => patch({ has: [] })}>
            {() => <OptionList options={counted(FEATURES, (id) => ({ has: filters.has.includes(id) ? filters.has : [...filters.has, id] }))} selected={new Set(filters.has)} onToggle={(id) => patch({ has: flip(filters.has, id) })} />}
          </FilterMenu>
          <FilterMenu total={total} label="Price" summary={PRICES.find((item) => item.id === filters.price)?.label} onClear={() => patch({ price: "" })}>
            {() => <OptionList single options={counted(PRICES, (price) => ({ price }))} selected={new Set([filters.price])} onToggle={(id) => patch({ price: filters.price === id ? "" : id })} />}
          </FilterMenu>
          <FilterMenu total={total} label="Context" summary={CONTEXTS.find((item) => item.id === filters.context)?.label} onClear={() => patch({ context: "" })}>
            {() => <OptionList single options={counted(CONTEXTS, (context) => ({ context }))} selected={new Set([filters.context])} onToggle={(id) => patch({ context: filters.context === id ? "" : id })} />}
          </FilterMenu>
          <FilterMenu total={total} label="Max output" summary={OUTPUTS.find((item) => item.id === filters.output)?.label} onClear={() => patch({ output: "" })}>
            {() => <OptionList single options={counted(OUTPUTS, (output) => ({ output }))} selected={new Set([filters.output])} onToggle={(id) => patch({ output: filters.output === id ? "" : id })} />}
          </FilterMenu>
          <FilterMenu total={total} label="Supply" summary={SUPPLY.find((item) => item.id === filters.supply)?.label} onClear={() => patch({ supply: "" })}>
            {() => <OptionList single options={counted(SUPPLY, (supply) => ({ supply }))} selected={new Set([filters.supply])} onToggle={(id) => patch({ supply: filters.supply === id ? "" : id })} />}
          </FilterMenu>
          <FilterMenu total={total} label="Released" summary={AGES.find((item) => item.id === filters.age)?.label} onClear={() => patch({ age: "" })}>
            {() => <OptionList single options={counted(AGES, (age) => ({ age }))} selected={new Set([filters.age])} onToggle={(id) => patch({ age: filters.age === id ? "" : id })} />}
          </FilterMenu>
          <FilterMenu total={total} label="More" summary={filters.hide.join() === BLANK.hide.join() ? null : "More"} onClear={() => patch({ hide: BLANK.hide })}>
            <OptionList options={HIDES} selected={new Set(filters.hide)} onToggle={(id) => patch({ hide: flip(filters.hide, id) })} />
          </FilterMenu>
          <div className="md:hidden">
            <FilterMenu label="Sort" summary={sortLabel}>
              {(close) => (
                <OptionList
                  single
                  options={SORT_CHOICES.map((item) => ({ id: item.label, label: item.label }))}
                  selected={new Set([sortLabel ?? ""])}
                  onToggle={(id) => {
                    const choice = SORT_CHOICES.find((item) => item.label === id);
                    if (choice) setSort(choice.sort);
                    close();
                  }}
                />
              )}
            </FilterMenu>
          </div>
          {dirty ? (
            <button type="button" onClick={() => setFilters(BLANK)} className="link px-2 text-[0.8438rem] whitespace-nowrap">
              Reset
            </button>
          ) : null}
        </div>
        <div className="flex items-center gap-3 md:ml-auto">
          <p className="num text-[0.875rem] text-muted" aria-live="polite">
            {total.toLocaleString("en-US")}
            {total === poolSize ? "" : ` of ${poolSize.toLocaleString("en-US")}`} models
          </p>
        </div>
      </div>

      <div className="lens strip max-md:-mx-4 max-md:px-4" role="group" aria-label="Columns">
        {VIEWS.map((item) => (
          <button key={item.id} type="button" className="lens-tab" aria-pressed={view === item.id} onClick={() => setView(item.id)}>
            {item.label}
          </button>
        ))}
        <p className="ml-auto truncate pl-6 text-[0.875rem] text-muted max-lg:hidden">{VIEWS.find((item) => item.id === view)?.note}</p>
      </div>

      {sorted.length === 0 ? (
        <Empty>
          <p>No {scope === "tested" ? "tested " : ""}models match these filters.</p>
          <div className="flex flex-wrap justify-center gap-2">
            {scope === "tested" ? (
              <button type="button" onClick={() => withRows("all", () => setScope("all"))} className="btn btn-primary">
                Search the full catalog
              </button>
            ) : null}
            <button type="button" onClick={() => setFilters(BLANK)} className="btn btn-outline">
              Reset filters
            </button>
          </div>
        </Empty>
      ) : (
        <DataTable
          label="AI models"
          rows={pageRows}
          total={total}
          offset={pager.start}
          columns={visible}
          rowKey={(row) => row.id}
          rowHref={(row) => modelHref(row.id)}
          sort={sort}
          onSort={(column) => setSort((current) => nextSort(current, column))}
          mobile={(row) => <MobileRow row={row} lab={brandOf(labs, row.lab)} volume={volume} view={view} />}
        />
      )}
      <Pager pager={pager} noun="models" />
    </section>
  );
}

/** Phones show one line of facts, chosen by the same views as the table. */
function phoneFacts(row: ModelRow, view: View, volume: number) {
  const bill = `${formatBill(monthlyBill(row.cost.input, row.cost.output, volume))} a month`;
  if (view === "quality") return `Coding ${row.coding?.toFixed(1) ?? "—"}, ${row.facts.tests} of ${TESTS} tests`;
  if (view === "cost") return `${bill}, ${formatPrice(row.cost.input)} in, ${formatPrice(row.cost.output)} out`;
  if (view === "build") return [`${formatTokens(row.outputLimit)} max output`, row.toolCall ? "tools" : "", row.structuredOutput ? "JSON" : "", row.reasoning ? "reasoning" : ""].filter(Boolean).join(", ");
  if (view === "risk") return `${row.openWeights ? "Open" : "Closed"} weights, ${row.providerCount} providers, ${formatDate(row.releaseDate)}`;
  return `${bill}, ${formatTokens(row.context)} context`;
}

function MobileRow({ row, lab, volume, view }: { row: ModelRow; lab: Brand; volume: number; view: View }) {
  return (
    <div className="flex items-center gap-2 py-3">
      <CompareToggle pick={{ id: row.id, name: row.name, lab }} />
      <Link href={modelHref(row.id)} prefetch={false} className="flex min-w-0 flex-1 items-center gap-3">
        <BrandLogo brand={lab} size="md" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[0.9375rem] font-semibold">{row.name}</span>
          <span className="num block truncate text-[0.8125rem] text-muted">
            {phoneFacts(row, view, volume)}
          </span>
        </span>
        <Score value={row.intelligence} />
      </Link>
    </div>
  );
}

function countBy(rows: ModelRow[], pick: (row: ModelRow) => string[]) {
  const counts = new Map<string, number>();
  for (const row of rows) for (const key of pick(row)) counts.set(key, (counts.get(key) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
