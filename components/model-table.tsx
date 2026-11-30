"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { BrandLogo, BrandStack } from "@/components/brand-logo";
import { CloseIcon, SearchIcon } from "@/components/icons";
import { Empty, Flag, HeadCell, Modalities, Pad, Sheet, useRowWindow } from "@/components/sheet";
import { cn } from "@/lib/cn";
import {
  formatDate,
  formatMonth,
  formatPrice,
  formatScore,
  formatTokens,
  labHref,
  modelHref,
  typeLabel,
} from "@/lib/format";
import type { Brand, ModelRow } from "@/lib/types";

type View = "overview" | "pricing" | "capabilities" | "limits" | "all";

const VIEWS: { id: View; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "pricing", label: "Pricing" },
  { id: "capabilities", label: "Capabilities" },
  { id: "limits", label: "Limits" },
  { id: "all", label: "All fields" },
];

type Ctx = { labs: Record<string, Brand>; providers: Record<string, Brand> };

type Column = {
  key: string;
  label: string;
  hint?: string;
  width: number;
  align?: "left" | "right" | "center";
  views: View[];
  sort?: (row: ModelRow) => number | string | null;
  cell: (row: ModelRow, ctx: Ctx) => ReactNode;
};

const price = (value: number | null) => (
  <span className={value === 0 ? "text-accent" : value === null ? "text-faint" : undefined}>{formatPrice(value)}</span>
);

const muted = (text: string) => <span className={text === "—" ? "text-faint" : "text-ink-2"}>{text}</span>;

const COLUMNS: Column[] = [
  {
    key: "name",
    label: "Model",
    width: 300,
    views: ["overview", "pricing", "capabilities", "limits", "all"],
    sort: (row) => row.name.toLowerCase(),
    cell: (row, ctx) => <Identity row={row} lab={ctx.labs[row.lab]} />,
  },
  {
    key: "lab",
    label: "Lab",
    width: 150,
    views: ["all"],
    sort: (row) => row.lab,
    cell: (row, ctx) => (
      <Link href={labHref(row.lab)} prefetch={false} className="inline-flex items-center gap-2 hover:text-accent">
        <BrandLogo brand={ctx.labs[row.lab] ?? { id: row.lab, name: row.lab, logo: false }} size="xs" />
        <span className="truncate">{ctx.labs[row.lab]?.name ?? row.lab}</span>
      </Link>
    ),
  },
  {
    key: "providers",
    label: "Providers",
    hint: "Providers serving this model",
    width: 132,
    views: ["overview", "pricing", "all"],
    sort: (row) => row.providerCount,
    cell: (row, ctx) => (
      <Link href={`${modelHref(row.id)}#providers`} prefetch={false} className="inline-flex items-center gap-2 hover:text-accent">
        <BrandStack
          brands={row.providers.slice(0, 3).map((id) => ctx.providers[id] ?? { id, name: id, logo: false })}
        />
        <span className="mono text-[0.78rem]">{row.providerCount}</span>
      </Link>
    ),
  },
  {
    key: "type",
    label: "Type",
    width: 112,
    views: ["capabilities", "all"],
    sort: (row) => typeLabel(row.type),
    cell: (row) => muted(typeLabel(row.type)),
  },
  {
    key: "family",
    label: "Family",
    width: 150,
    views: ["capabilities", "all"],
    sort: (row) => row.family,
    cell: (row) => <span className="mono text-[0.76rem] text-ink-2">{row.family ?? "—"}</span>,
  },
  {
    key: "input",
    label: "Input",
    hint: "Input modalities",
    width: 112,
    views: ["overview", "capabilities", "all"],
    sort: (row) => row.input.length,
    cell: (row) => <Modalities list={row.input} />,
  },
  {
    key: "output",
    label: "Output",
    hint: "Output modalities",
    width: 96,
    views: ["capabilities", "all"],
    sort: (row) => row.output.length,
    cell: (row) => <Modalities list={row.output} />,
  },
  flagColumn("reasoning", "Reasoning", (row) => row.reasoning, ["overview", "capabilities", "all"]),
  flagColumn("toolCall", "Tool call", (row) => row.toolCall, ["overview", "capabilities", "all"]),
  flagColumn("structured", "Structured", (row) => row.structuredOutput, ["overview", "capabilities", "all"], "Structured output"),
  flagColumn("temperature", "Temperature", (row) => row.temperature, ["overview", "capabilities", "all"]),
  flagColumn("attachment", "Attachments", (row) => row.attachment, ["capabilities", "all"], "Accepts file attachments"),
  {
    key: "weights",
    label: "Weights",
    width: 92,
    views: ["overview", "capabilities", "all"],
    sort: (row) => (row.openWeights === null ? null : row.openWeights ? 1 : 0),
    cell: (row) =>
      row.openWeights === null ? (
        <span className="text-faint">—</span>
      ) : row.openWeights ? (
        <span className="pill pill-accent">Open</span>
      ) : (
        <span className="text-[0.8rem] text-muted">Closed</span>
      ),
  },
  priceColumn("costInput", "Input", "Input, $ per 1M tokens", (row) => row.cost.input, ["overview", "pricing", "all"]),
  priceColumn("costOutput", "Output", "Output, $ per 1M tokens", (row) => row.cost.output, ["overview", "pricing", "all"]),
  priceColumn("costReasoning", "Reasoning", "Reasoning tokens, $ per 1M", (row) => row.cost.reasoning, ["pricing", "all"]),
  priceColumn("cacheRead", "Cache read", "Cached input read, $ per 1M", (row) => row.cost.cacheRead, ["pricing", "all"]),
  priceColumn("cacheWrite", "Cache write", "Cache write, $ per 1M", (row) => row.cost.cacheWrite, ["pricing", "all"]),
  priceColumn("audioIn", "Audio in", "Audio input, $ per 1M", (row) => row.cost.inputAudio, ["pricing", "all"]),
  priceColumn("audioOut", "Audio out", "Audio output, $ per 1M", (row) => row.cost.outputAudio, ["pricing", "all"]),
  tokenColumn("context", "Context", "Context window, tokens", (row) => row.context, ["overview", "pricing", "limits", "all"]),
  tokenColumn("inputLimit", "Input limit", "Maximum input tokens", (row) => row.inputLimit, ["limits", "all"]),
  tokenColumn("outputLimit", "Output limit", "Maximum output tokens", (row) => row.outputLimit, ["overview", "limits", "all"]),
  {
    key: "knowledge",
    label: "Knowledge",
    hint: "Training data cutoff",
    width: 104,
    views: ["capabilities", "limits", "all"],
    sort: (row) => row.knowledge,
    cell: (row) => muted(formatMonth(row.knowledge)),
  },
  {
    key: "released",
    label: "Released",
    width: 116,
    views: ["overview", "limits", "all"],
    sort: (row) => row.releaseDate,
    cell: (row) => muted(formatDate(row.releaseDate)),
  },
  {
    key: "updated",
    label: "Updated",
    width: 116,
    views: ["overview", "limits", "all"],
    sort: (row) => row.lastUpdated,
    cell: (row) => muted(formatDate(row.lastUpdated)),
  },
  {
    key: "intelligence",
    label: "Intelligence",
    hint: "Intelligence Index",
    width: 108,
    align: "right",
    views: ["overview", "all"],
    sort: (row) => row.intelligence,
    cell: (row) => (
      <span className={cn("num", row.intelligence === null && "text-faint")}>{formatScore(row.intelligence)}</span>
    ),
  },
  {
    key: "status",
    label: "Status",
    width: 108,
    views: ["all"],
    sort: (row) => row.status,
    cell: (row) =>
      row.status ? <span className="pill capitalize">{row.status}</span> : <span className="text-[0.8rem] text-muted">Active</span>,
  },
];

function flagColumn(
  key: string,
  label: string,
  pick: (row: ModelRow) => boolean | null,
  views: View[],
  hint?: string,
): Column {
  return {
    key,
    label,
    hint,
    width: 96,
    align: "center",
    views,
    sort: (row) => {
      const value = pick(row);
      return value === null ? null : value ? 1 : 0;
    },
    cell: (row) => (
      <span className="block text-center">
        <Flag value={pick(row)} />
      </span>
    ),
  };
}

function priceColumn(
  key: string,
  label: string,
  hint: string,
  pick: (row: ModelRow) => number | null,
  views: View[],
): Column {
  return {
    key,
    label,
    hint,
    width: 92,
    align: "right",
    views,
    sort: pick,
    cell: (row) => <span className="num block">{price(pick(row))}</span>,
  };
}

function tokenColumn(
  key: string,
  label: string,
  hint: string,
  pick: (row: ModelRow) => number | null,
  views: View[],
): Column {
  return {
    key,
    label,
    hint,
    width: 100,
    align: "right",
    views,
    sort: pick,
    cell: (row) => (
      <span className={cn("num block", pick(row) === null && "text-faint")}>{formatTokens(pick(row))}</span>
    ),
  };
}

function Identity({ row, lab }: { row: ModelRow; lab?: Brand }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <BrandLogo brand={lab ?? { id: row.lab, name: row.lab, logo: false }} size="md" />
      <span className="min-w-0">
        <Link
          href={modelHref(row.id)}
          prefetch={false}
          className="block truncate text-[0.84rem] leading-[1.15rem] font-medium tracking-[-0.01em] hover:text-accent"
        >
          {row.name}
        </Link>
        <span className="mono block truncate text-[0.7rem] leading-4 text-muted">{row.id}</span>
      </span>
    </span>
  );
}

const TOGGLES = [
  { key: "reasoning", label: "Reasoning", test: (row: ModelRow) => row.reasoning === true },
  { key: "tools", label: "Tool call", test: (row: ModelRow) => row.toolCall === true },
  { key: "structured", label: "Structured", test: (row: ModelRow) => row.structuredOutput === true },
  { key: "vision", label: "Vision", test: (row: ModelRow) => row.input.includes("image") },
  { key: "open", label: "Open weights", test: (row: ModelRow) => row.openWeights === true },
  { key: "free", label: "Free", test: (row: ModelRow) => row.cost.input === 0 && row.cost.output === 0 },
  { key: "active", label: "Hide deprecated", test: (row: ModelRow) => row.status !== "deprecated" },
] as const;

type ToggleKey = (typeof TOGGLES)[number]["key"];

export function ModelTable({
  rows,
  labs,
  providers,
  lockedLab,
  initialView = "overview",
  bare = false,
}: {
  rows: ModelRow[];
  labs: Record<string, Brand>;
  providers: Record<string, Brand>;
  lockedLab?: string;
  initialView?: View;
  /** Rows arrive already filtered; render only the column views and the sheet. */
  bare?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [lab, setLab] = useState("all");
  const [provider, setProvider] = useState("all");
  const [type, setType] = useState("all");
  const [toggles, setToggles] = useState<Set<ToggleKey>>(new Set());
  const [view, setView] = useState<View>(initialView);
  const [sort, setSort] = useState<{ key: string; dir: "asc" | "desc" }>({ key: "updated", dir: "desc" });

  const labOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of rows) counts.set(row.lab, (counts.get(row.lab) ?? 0) + 1);
    return [...counts.entries()]
      .map(([id, count]) => ({ id, name: labs[id]?.name ?? id, count }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [labs, rows]);

  const providerOptions = useMemo(
    () => Object.values(providers).sort((a, b) => a.name.localeCompare(b.name)),
    [providers],
  );

  const typeOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of rows) {
      const label = typeLabel(row.type);
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [rows]);

  const needle = query.trim().toLowerCase();

  const filtered = useMemo(() => {
    const active = TOGGLES.filter((toggle) => toggles.has(toggle.key));
    return rows.filter((row) => {
      if (lab !== "all" && row.lab !== lab) return false;
      if (type !== "all" && typeLabel(row.type) !== type) return false;
      if (provider !== "all" && !row.providers.includes(provider)) return false;
      for (const toggle of active) if (!toggle.test(row)) return false;
      if (!needle) return true;
      const labName = labs[row.lab]?.name ?? row.lab;
      return `${row.name} ${row.id} ${labName} ${row.family ?? ""}`.toLowerCase().includes(needle);
    });
  }, [lab, labs, needle, provider, rows, toggles, type]);

  const sorted = useMemo(() => {
    const column = COLUMNS.find((item) => item.key === sort.key);
    if (!column?.sort) return filtered;
    const pick = column.sort;
    const factor = sort.dir === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const x = pick(a);
      const y = pick(b);
      if (x === null && y === null) return 0;
      if (x === null) return 1;
      if (y === null) return -1;
      if (typeof x === "string" && typeof y === "string") return x.localeCompare(y) * factor;
      return ((x as number) - (y as number)) * factor;
    });
  }, [filtered, sort]);

  const columns = COLUMNS.filter((column) => column.views.includes(view));
  const width = columns.reduce((sum, column) => sum + column.width, 0);
  const { ref, start, end } = useRowWindow(sorted.length, `${view}|${sort.key}|${sort.dir}|${needle}|${lab}|${type}|${provider}|${[...toggles].join()}`);
  const ctx = { labs, providers };

  const dirty = needle || lab !== "all" || provider !== "all" || type !== "all" || toggles.size > 0;

  function toggleSort(key: string) {
    setSort((current) =>
      current.key === key
        ? { key, dir: current.dir === "asc" ? "desc" : "asc" }
        : { key, dir: key === "name" || key === "lab" ? "asc" : "desc" },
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
    setLab("all");
    setProvider("all");
    setType("all");
    setToggles(new Set());
  }

  const viewSwitch = (
    <div className="seg strip max-w-full" role="group" aria-label="Columns">
      {VIEWS.map((item) => (
        <button key={item.id} type="button" aria-pressed={view === item.id} onClick={() => setView(item.id)}>
          {item.label}
        </button>
      ))}
    </div>
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      {bare ? <div className="flex">{viewSwitch}</div> : null}
      <div className={cn("flex flex-col gap-2", bare && "hidden")}>
        <div className="flex flex-wrap items-center gap-2">
          <label className="field min-w-0 flex-1 basis-64 md:max-w-sm">
            <SearchIcon size={15} className="text-muted" />
            <span className="sr-only">Filter models</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Filter by name, id, lab, family"
              autoComplete="off"
              className="min-w-0 flex-1 bg-transparent text-[0.84rem] outline-none placeholder:text-faint"
            />
            {query ? (
              <button type="button" onClick={() => setQuery("")} aria-label="Clear filter" className="cursor-pointer text-muted hover:text-ink">
                <CloseIcon size={14} />
              </button>
            ) : null}
          </label>

          {lockedLab ? null : (
            <label>
              <span className="sr-only">Lab</span>
              <select value={lab} onChange={(event) => setLab(event.target.value)} className="select">
                <option value="all">All labs</option>
                {labOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name} ({option.count})
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            <span className="sr-only">Provider</span>
            <select value={provider} onChange={(event) => setProvider(event.target.value)} className="select max-w-48">
              <option value="all">Any provider</option>
              {providerOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Type</span>
            <select value={type} onChange={(event) => setType(event.target.value)} className="select">
              <option value="all">All types</option>
              {typeOptions.map(([label, count]) => (
                <option key={label} value={label}>
                  {label} ({count})
                </option>
              ))}
            </select>
          </label>

          <div className="ml-auto max-w-full">{viewSwitch}</div>
        </div>

        <div className="strip flex items-center gap-2 pb-0.5">
          {TOGGLES.map((toggle) => (
            <button
              key={toggle.key}
              type="button"
              className="toggle h-8! text-[0.78rem]!"
              aria-pressed={toggles.has(toggle.key)}
              onClick={() => flip(toggle.key)}
            >
              {toggle.label}
            </button>
          ))}
          {dirty ? (
            <button type="button" onClick={reset} className="ml-1 cursor-pointer text-[0.78rem] font-medium whitespace-nowrap text-muted hover:text-ink">
              Clear all
            </button>
          ) : null}
          <p className="mono ml-auto shrink-0 pl-3 text-[0.75rem] text-muted" aria-live="polite">
            {sorted.length.toLocaleString("en-US")}
            {sorted.length !== rows.length ? ` of ${rows.length.toLocaleString("en-US")}` : ""} models
          </p>
        </div>
      </div>

      <div className="min-h-0 flex-1">
        {sorted.length === 0 ? (
          <Empty>
            Nothing matches these filters.{" "}
            <button type="button" onClick={reset} className="link ml-1 cursor-pointer">
              Clear them
            </button>
          </Empty>
        ) : (
          <Sheet label="AI models" width={width} scrollRef={ref}>
            <colgroup>
              {columns.map((column) => (
                <col key={column.key} style={{ width: column.width }} />
              ))}
            </colgroup>
            <thead>
              <tr>
                {columns.map((column, index) => (
                  <HeadCell
                    key={column.key}
                    label={column.label}
                    hint={column.hint}
                    align={column.align}
                    pin={index === 0}
                    sort={sort.key === column.key ? sort.dir : null}
                    onSort={column.sort ? () => toggleSort(column.key) : undefined}
                  />
                ))}
              </tr>
            </thead>
            <tbody>
              <Pad rows={start} cols={columns.length} />
              {sorted.slice(start, end).map((row) => (
                <tr key={row.id}>
                  {columns.map((column, index) =>
                    index === 0 ? (
                      <th key={column.key} scope="row" data-pin="">
                        {column.cell(row, ctx)}
                      </th>
                    ) : (
                      <td key={column.key}>{column.cell(row, ctx)}</td>
                    ),
                  )}
                </tr>
              ))}
              <Pad rows={sorted.length - end} cols={columns.length} />
            </tbody>
          </Sheet>
        )}
      </div>
    </div>
  );
}
