"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandLogo, BrandStack } from "@/components/brand-logo";
import { ArrowIcon, CheckIcon, CloseIcon, ModalityIcon, SearchIcon, SortIcon } from "@/components/icons";
import { CardGrid } from "@/components/model-cards";
import { cn } from "@/lib/cn";
import { formatDate, formatPrice, formatScore, formatTokens, MODALITY_LABEL, modelHref, typeLabel } from "@/lib/format";
import type { Brand, ModelRow } from "@/lib/types";

const ROW_H = 60;
const NEW_WINDOW_DAYS = 21;

type Ctx = { labs: Record<string, Brand>; providers: Record<string, Brand>; topScore: number; newSince: string };

type Column = {
  key: string;
  label: string;
  hint?: string;
  /** Fixed width in px; the model column flexes instead. */
  width: number;
  align?: "left" | "right" | "center";
  /** Direction used the first time the column is sorted. */
  first?: "asc" | "desc";
  sort: (row: ModelRow) => number | string | null;
  cell: (row: ModelRow, ctx: Ctx) => ReactNode;
};

const brandOf = (map: Record<string, Brand>, id: string): Brand => map[id] ?? { id, name: id, logo: false };
const bool = (value: boolean | null) => (value === null ? null : value ? 1 : 0);

const COLUMNS: Column[] = [
  {
    key: "model",
    label: "Model",
    width: 240,
    first: "asc",
    sort: (row) => row.name.toLowerCase(),
    cell: (row, ctx) => {
      const lab = brandOf(ctx.labs, row.lab);
      return (
        <span className="flex min-w-0 items-center gap-3">
          <span className="row-logo">
            <BrandLogo brand={lab} size="md" />
          </span>
          <span className="min-w-0">
            <span className="flex min-w-0 items-center gap-1.5">
              <Link href={modelHref(row.id)} prefetch={false} className="row-name truncate">
                {row.name}
              </Link>
              {row.releaseDate && row.releaseDate >= ctx.newSince ? <span className="tag-new">New</span> : null}
            </span>
            <span className="flex min-w-0 items-center gap-1.5 text-[0.72rem] leading-4 text-muted">
              <span className="shrink-0">{lab.name}</span>
              <span className="text-faint">·</span>
              <span className="mono truncate text-[0.68rem]">{row.id.split("/").slice(1).join("/")}</span>
            </span>
          </span>
        </span>
      );
    },
  },
  {
    key: "providers",
    label: "Providers",
    hint: "APIs serving this model",
    width: 96,
    first: "desc",
    sort: (row) => row.providerCount,
    cell: (row, ctx) => (
      <Link href={`${modelHref(row.id)}#providers`} prefetch={false} className="inline-flex items-center gap-1.5 hover:text-accent">
        <BrandStack brands={row.providers.slice(0, 3).map((id) => brandOf(ctx.providers, id))} />
        <span className="mono text-[0.76rem] text-ink-2">{row.providerCount}</span>
      </Link>
    ),
  },
  {
    key: "context",
    label: "Context",
    hint: "Context window, tokens",
    width: 72,
    align: "right",
    first: "desc",
    sort: (row) => row.context,
    cell: (row) => <Num value={formatTokens(row.context)} />,
  },
  {
    key: "output",
    label: "Output",
    hint: "Maximum output tokens",
    width: 72,
    align: "right",
    first: "desc",
    sort: (row) => row.outputLimit,
    cell: (row) => <Num value={formatTokens(row.outputLimit)} />,
  },
  {
    key: "modalities",
    label: "Modalities",
    hint: "Input → output",
    width: 104,
    first: "desc",
    sort: (row) => row.input.length + row.output.length,
    cell: (row) => (
      <span className="modal-pair">
        <Icons list={row.input} />
        <ArrowIcon size={10} className="shrink-0 text-faint" />
        <Icons list={row.output} />
      </span>
    ),
  },
  boolColumn("reasoning", "Reasoning", "Reasoning", (row) => row.reasoning),
  boolColumn("tools", "Tools", "Tool calling", (row) => row.toolCall),
  boolColumn("structured", "JSON", "Structured output", (row) => row.structuredOutput),
  boolColumn("temperature", "Temp", "Temperature control", (row) => row.temperature),
  {
    key: "weights",
    label: "Weights",
    width: 72,
    first: "desc",
    sort: (row) => bool(row.openWeights),
    cell: (row) =>
      row.openWeights === null ? (
        <span className="text-faint">—</span>
      ) : row.openWeights ? (
        <span className="pill-open">Open</span>
      ) : (
        <span className="text-[0.76rem] text-muted">Closed</span>
      ),
  },
  {
    key: "price",
    label: "Price / 1M",
    hint: "Input / output, USD per million tokens",
    width: 120,
    align: "right",
    first: "asc",
    sort: (row) => (row.cost.input === null ? null : row.cost.input * 3 + (row.cost.output ?? 0)),
    cell: (row) => {
      if (row.cost.input === null && row.cost.output === null) return <span className="text-faint">—</span>;
      if (row.cost.input === 0 && row.cost.output === 0) return <span className="pill-free">Free</span>;
      return (
        <span className="mono text-[0.8rem] font-medium">
          {formatPrice(row.cost.input)}
          <span className="text-faint"> / </span>
          <span className="font-normal text-muted">{formatPrice(row.cost.output)}</span>
        </span>
      );
    },
  },
  {
    key: "cache",
    label: "Cache",
    hint: "Cached input read, USD per million tokens",
    width: 68,
    align: "right",
    first: "asc",
    sort: (row) => row.cost.cacheRead,
    cell: (row) => <Num value={formatPrice(row.cost.cacheRead)} muted />,
  },
  {
    key: "intelligence",
    label: "Intelligence",
    hint: "Intelligence Index",
    width: 112,
    first: "desc",
    sort: (row) => row.intelligence,
    cell: (row, ctx) =>
      row.intelligence === null ? (
        <span className="text-faint">—</span>
      ) : (
        <span className="flex w-full items-center gap-2">
          <span className={cn("mono w-8 text-[0.8rem] font-semibold", row.intelligence === ctx.topScore && "text-accent")}>
            {formatScore(row.intelligence)}
          </span>
          <span className="score-track" aria-hidden="true">
            <span
              className={cn("score-fill", row.intelligence === ctx.topScore && "score-top")}
              style={{ width: `${(row.intelligence / ctx.topScore) * 100}%` }}
            />
          </span>
        </span>
      ),
  },
  {
    key: "released",
    label: "Released",
    width: 92,
    first: "desc",
    sort: (row) => row.releaseDate,
    cell: (row) => <Day value={row.releaseDate} />,
  },
  {
    key: "updated",
    label: "Updated",
    width: 92,
    first: "desc",
    sort: (row) => row.lastUpdated,
    cell: (row) => <Day value={row.lastUpdated} />,
  },
];

function boolColumn(key: string, label: string, hint: string, pick: (row: ModelRow) => boolean | null): Column {
  return {
    key,
    label,
    hint,
    width: key === "reasoning" ? 76 : 52,
    align: "center",
    first: "desc",
    sort: (row) => bool(pick(row)),
    cell: (row) => <Bool value={pick(row)} label={hint} />,
  };
}

function Num({ value, muted = false }: { value: string; muted?: boolean }) {
  return <span className={cn("mono text-[0.78rem]", value === "—" ? "text-faint" : muted ? "text-ink-2" : undefined)}>{value}</span>;
}

function Day({ value }: { value: string | null }) {
  return <span className={cn("text-[0.76rem]", value ? "text-ink-2" : "text-faint")}>{formatDate(value)}</span>;
}

function Bool({ value, label }: { value: boolean | null; label: string }) {
  if (value === null) {
    return (
      <span className="bool bool-unknown" role="img" aria-label={`${label}: unknown`}>
        ?
      </span>
    );
  }
  return value ? (
    <span className="bool bool-yes" role="img" aria-label={`${label}: yes`}>
      <CheckIcon size={12} strokeWidth={2} />
    </span>
  ) : (
    <span className="bool bool-no" role="img" aria-label={`${label}: no`} />
  );
}

function Icons({ list }: { list: string[] }) {
  if (list.length === 0) return <span className="text-faint">—</span>;
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={list.map((kind) => MODALITY_LABEL[kind] ?? kind).join(", ")}>
      {list.map((kind) => (
        <span key={kind} title={MODALITY_LABEL[kind] ?? kind}>
          <ModalityIcon kind={kind} size={13} />
        </span>
      ))}
    </span>
  );
}

const TOGGLES = [
  { key: "reasoning", label: "Reasoning", test: (row: ModelRow) => row.reasoning === true },
  { key: "tools", label: "Tool calling", test: (row: ModelRow) => row.toolCall === true },
  { key: "structured", label: "Structured output", test: (row: ModelRow) => row.structuredOutput === true },
  { key: "vision", label: "Vision", test: (row: ModelRow) => row.input.includes("image") },
  { key: "open", label: "Open weights", test: (row: ModelRow) => row.openWeights === true },
  { key: "long", label: "1M+ context", test: (row: ModelRow) => (row.context ?? 0) >= 1_000_000 },
  { key: "free", label: "Free", test: (row: ModelRow) => row.cost.input === 0 && row.cost.output === 0 },
  { key: "active", label: "Hide deprecated", test: (row: ModelRow) => row.status !== "deprecated" },
  {
    key: "notable",
    label: "Notable models",
    test: (row: ModelRow) => !/(abliterated|uncensored|obliterat)/i.test(`${row.name} ${row.id} ${row.lab}`),
  },
] as const;

type ToggleKey = (typeof TOGGLES)[number]["key"];

const TEMPLATE = COLUMNS.map((column) => (column.key === "model" ? `minmax(${column.width}px, 1fr)` : `${column.width}px`)).join(" ");
const MIN_WIDTH = COLUMNS.reduce((sum, column) => sum + column.width, 0);

export function ModelIndex({
  rows,
  labs,
  providers,
  heading,
  lockedLab,
  asOf,
}: {
  rows: ModelRow[];
  labs: Record<string, Brand>;
  providers: Record<string, Brand>;
  heading: ReactNode;
  lockedLab?: string;
  /** Snapshot day (YYYY-MM-DD); models released in the preceding weeks are marked new. */
  asOf: string;
}) {
  const [query, setQuery] = useState("");
  const [lab, setLab] = useState(lockedLab ?? "all");
  const [provider, setProvider] = useState("all");
  const [type, setType] = useState("all");
  const [toggles, setToggles] = useState<Set<ToggleKey>>(new Set(["notable"]));
  const [sort, setSort] = useState<{ key: string; dir: "asc" | "desc" }>({ key: "updated", dir: "desc" });
  const [mode, setMode] = useState<"table" | "cards">("table");

  useEffect(() => {
    if (window.innerWidth < 768) {
      setMode("cards");
    }
  }, []);

  const router = useRouter();
  const top = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const needle = query.trim().toLowerCase();

  const labOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of rows) counts.set(row.lab, (counts.get(row.lab) ?? 0) + 1);
    return [...counts.entries()]
      .map(([id, count]) => ({ id, name: brandOf(labs, id).name, count }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [labs, rows]);

  const providerOptions = useMemo(() => {
    const used = new Set(rows.flatMap((row) => row.providers));
    return Object.values(providers)
      .filter((brand) => used.has(brand.id))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [providers, rows]);

  const typeOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of rows) counts.set(typeLabel(row.type), (counts.get(typeLabel(row.type)) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [rows]);

  const shown = useMemo(() => {
    const active = TOGGLES.filter((toggle) => toggles.has(toggle.key));
    const column = COLUMNS.find((item) => item.key === sort.key) ?? COLUMNS[0];
    const factor = sort.dir === "asc" ? 1 : -1;
    return rows
      .filter((row) => {
        if (lab !== "all" && row.lab !== lab) return false;
        if (type !== "all" && typeLabel(row.type) !== type) return false;
        if (provider !== "all" && !row.providers.includes(provider)) return false;
        for (const toggle of active) if (!toggle.test(row)) return false;
        if (!needle) return true;
        return `${row.name} ${row.id} ${brandOf(labs, row.lab).name} ${row.family ?? ""}`.toLowerCase().includes(needle);
      })
      .sort((a, b) => {
        const x = column.sort(a);
        const y = column.sort(b);
        if (x === null && y === null) return a.name.localeCompare(b.name);
        if (x === null) return 1;
        if (y === null) return -1;
        if (typeof x === "string" && typeof y === "string") return x.localeCompare(y) * factor;
        return ((x as number) - (y as number)) * factor;
      });
  }, [lab, labs, needle, provider, rows, sort, toggles, type]);

  const ctx: Ctx = useMemo(
    () => ({
      labs,
      providers,
      topScore: Math.max(1, ...rows.map((row) => row.intelligence ?? 0)),
      newSince: new Date(Date.parse(asOf) - NEW_WINDOW_DAYS * 86_400_000).toISOString().slice(0, 10),
    }),
    [asOf, labs, providers, rows],
  );

  const filterKey = `${needle}|${lab}|${provider}|${type}|${[...toggles].join()}|${sort.key}|${sort.dir}|${mode}`;
  const dirty = needle !== "" || (lab !== "all" && !lockedLab) || provider !== "all" || type !== "all" || toggles.size > 0;
  const { list, start, end } = useWindowRows(shown.length, filterKey);

  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    const anchor = top.current;
    if (!anchor) return;
    const y = anchor.getBoundingClientRect().top + window.scrollY - (document.querySelector("header")?.offsetHeight ?? 56);
    if (window.scrollY > y) window.scrollTo({ top: y });
  }, [filterKey]);

  useEffect(() => {
    const scroller = body.current;
    if (!scroller) return;
    const sync = () => {
      if (head.current) head.current.scrollLeft = scroller.scrollLeft;
    };
    scroller.addEventListener("scroll", sync, { passive: true });
    return () => scroller.removeEventListener("scroll", sync);
  }, [mode]);

  function sortBy(column: Column) {
    setSort((current) =>
      current.key === column.key ? { key: column.key, dir: current.dir === "asc" ? "desc" : "asc" } : { key: column.key, dir: column.first ?? "desc" },
    );
  }

  function flip(key: ToggleKey) {
    setToggles((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function reset() {
    setQuery("");
    if (!lockedLab) setLab("all");
    setProvider("all");
    setType("all");
    setToggles(new Set());
  }

  return (
    <div className="pb-16">
      <div className="wrap pt-8 pb-8 md:pt-12 md:pb-10">{heading}</div>

      <div ref={top} aria-hidden="true" />
      <div ref={bar} className="sticky top-24 z-40 bg-canvas md:top-14">
        <div className="wrap flex flex-col gap-2 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <label className="field h-9! min-w-0 flex-1 basis-40 md:max-w-sm">
              <SearchIcon size={15} className="text-muted" />
              <span className="sr-only">Search models</span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={`Search ${rows.length.toLocaleString("en-US")} models`}
                autoComplete="off"
                spellCheck={false}
                className="min-w-0 flex-1 bg-transparent text-[0.84rem] outline-none placeholder:text-faint"
              />
              {query ? (
                <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="cursor-pointer text-muted hover:text-ink">
                  <CloseIcon size={14} />
                </button>
              ) : null}
            </label>
            <div className="strip order-last flex w-full gap-2 md:order-none md:w-auto">
              {lockedLab ? null : (
                <Picker label="Lab" value={lab} onChange={setLab} all="All labs">
                  {labOptions.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.name} ({option.count})
                    </option>
                  ))}
                </Picker>
              )}
              <Picker label="Provider" value={provider} onChange={setProvider} all="Any provider">
                {providerOptions.map((brand) => (
                  <option key={brand.id} value={brand.id}>
                    {brand.name}
                  </option>
                ))}
              </Picker>
              <Picker label="Type" value={type} onChange={setType} all="All types">
                {typeOptions.map(([label, total]) => (
                  <option key={label} value={label}>
                    {label} ({total})
                  </option>
                ))}
              </Picker>
            </div>
            <div className="ml-auto flex items-center gap-3">
              <span className="mono text-[0.74rem] text-muted max-sm:sr-only" aria-live="polite">
                {shown.length.toLocaleString("en-US")}
                {shown.length !== rows.length ? ` of ${rows.length.toLocaleString("en-US")}` : ""} models
              </span>
              <div className="seg" role="group" aria-label="Layout">
                <button type="button" aria-pressed={mode === "table"} onClick={() => setMode("table")}>
                  Table
                </button>
                <button type="button" aria-pressed={mode === "cards"} onClick={() => setMode("cards")}>
                  Cards
                </button>
              </div>
            </div>
          </div>
          <div className="strip flex items-center gap-1.5">
            {TOGGLES.map((toggle) => (
              <button key={toggle.key} type="button" className="chip chip-sm" aria-pressed={toggles.has(toggle.key)} onClick={() => flip(toggle.key)}>
                {toggle.label}
              </button>
            ))}
            {dirty ? (
              <button type="button" onClick={reset} className="ml-1 shrink-0 cursor-pointer text-[0.76rem] font-medium whitespace-nowrap text-accent hover:underline">
                Clear all
              </button>
            ) : null}
          </div>
        </div>

        {mode === "table" && shown.length ? (
          <div className="index-head" aria-hidden="true">
            <div ref={head} className="index-frame index-frame-top overflow-hidden">
              <div className="index-row" style={{ gridTemplateColumns: TEMPLATE, minWidth: MIN_WIDTH }}>
                {COLUMNS.map((column, index) => (
                  <button
                    key={column.key}
                    type="button"
                    tabIndex={-1}
                    title={column.hint}
                    onClick={() => sortBy(column)}
                    className={cn(
                      "index-cell index-th",
                      index === 0 && "index-pin",
                      column.align === "right" && "justify-end",
                      column.align === "center" && "justify-center",
                      sort.key === column.key && "text-ink",
                    )}
                  >
                    {column.label}
                    <SortIcon dir={sort.key === column.key ? sort.dir : null} className={sort.key === column.key ? "" : "opacity-0"} />
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="h-1" />
        )}
      </div>

      {shown.length === 0 ? (
        <div className="wrap py-24 text-center">
          <p className="text-[1rem] font-medium">No models match these filters.</p>
          <button type="button" onClick={reset} className="link mt-2 cursor-pointer text-[0.86rem] text-muted">
            Clear filters
          </button>
        </div>
      ) : mode === "cards" ? (
        <div className="wrap pt-4">
          <CardGrid rows={shown} labs={labs} providers={providers} resetKey={filterKey} />
        </div>
      ) : (
        <div ref={body} className="index-frame index-frame-body overflow-x-auto">
          <div
            ref={list}
            role="table"
            aria-label="AI models"
            aria-rowcount={shown.length}
            className="relative"
            style={{ minWidth: MIN_WIDTH, height: shown.length * ROW_H }}
          >
            <div role="row" className="sr-only">
              {COLUMNS.map((column) => (
                <span key={column.key} role="columnheader">
                  {column.label}
                </span>
              ))}
            </div>
            {shown.slice(start, end).map((row, offset) => (
              <div
                key={row.id}
                role="row"
                aria-rowindex={start + offset + 1}
                onMouseEnter={() => router.prefetch(modelHref(row.id))}
                onPointerDown={() => router.prefetch(modelHref(row.id))}
                onClick={(event) => {
                  if (!(event.target as HTMLElement).closest("a")) router.push(modelHref(row.id));
                }}
                className="index-row index-tr absolute inset-x-0"
                style={{ top: (start + offset) * ROW_H, height: ROW_H, gridTemplateColumns: TEMPLATE }}
              >
                {COLUMNS.map((column, index) => (
                  <div
                    key={column.key}
                    role={index === 0 ? "rowheader" : "cell"}
                    className={cn(
                      "index-cell",
                      index === 0 && "index-pin",
                      column.align === "right" && "justify-end",
                      column.align === "center" && "justify-center",
                    )}
                  >
                    {column.cell(row, ctx)}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Picker({
  label,
  value,
  onChange,
  all,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  all: string;
  children: ReactNode;
}) {
  return (
    <label className="shrink-0">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={cn("select h-9! max-w-48", value !== "all" && "border-accent-line! bg-accent-soft! text-accent!")}
      >
        <option value="all">{all}</option>
        {children}
      </select>
    </label>
  );
}

function useWindowRows(count: number, resetKey: string) {
  const list = useRef<HTMLDivElement>(null);
  const [range, setRange] = useState({ start: 0, end: 40 });

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      const el = list.current;
      if (!el) return;
      const above = Math.max(0, -el.getBoundingClientRect().top);
      const start = Math.max(0, Math.floor(above / ROW_H) - 10);
      const end = Math.min(count, Math.ceil((above + window.innerHeight) / ROW_H) + 10);
      setRange((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
    };
    measure();
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [count, resetKey]);

  return { list, ...range };
}
