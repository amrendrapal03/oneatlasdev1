"use client";

import { useMemo, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { SortedTable, type Column } from "@/components/data-table";
import { SearchField } from "@/components/filter-menu";
import { Flag, Price, ProviderLink, Text, Tokens } from "@/components/model-cells";
import { unpackRows, type Packed } from "@/lib/pack";
import { formatDate, formatPrice, formatTokens } from "@/lib/format";
import type { Brand, Offering } from "@/lib/types";

export type OfferingRow = Pick<Offering, "modelId" | "context" | "inputLimit" | "outputLimit" | "cost" | "reasoning" | "toolCall" | "structuredOutput" | "temperature" | "lastUpdated"> & {
  provider: Brand;
  /** Position in the default order: the lab's own API, then the largest providers. */
  order: number;
  primary: boolean;
};

const byOrder = (a: OfferingRow, b: OfferingRow) => a.order - b.order;
const flag = (value: boolean | null) => (value === null ? null : value ? 1 : 0);

const VIEWS = [
  { id: "prices", label: "Prices", keys: ["provider", "input", "output", "cacheRead", "cacheWrite", "context", "updated"] },
  { id: "limits", label: "Limits", keys: ["provider", "context", "inputLimit", "outputLimit", "updated"] },
  { id: "features", label: "Features", keys: ["provider", "reasoning", "tools", "json", "temperature"] },
  { id: "all", label: "All", keys: null },
] as const;

const money = (key: string, label: string, width: number, pick: (row: OfferingRow) => number | null): Column<OfferingRow> => ({
  key,
  label,
  hint: "USD per 1M tokens",
  width,
  align: "right",
  first: "asc",
  sort: pick,
  cell: (row) => <Price value={pick(row)} />,
});
const tokens = (key: string, label: string, pick: (row: OfferingRow) => number | null): Column<OfferingRow> => ({ key, label, width: 104, align: "right", sort: pick, cell: (row) => <Tokens value={pick(row)} /> });
const support = (key: string, label: string, pick: (row: OfferingRow) => boolean | null): Column<OfferingRow> => ({
  key,
  label,
  width: 112,
  align: "center",
  sort: (row) => flag(pick(row)),
  cell: (row) => <Flag value={pick(row)} label={label} />,
});

const COLUMNS: Column<OfferingRow>[] = [
  {
    key: "provider",
    label: "Provider",
    width: 300,
    first: "asc",
    sort: (row) => row.provider.name.toLowerCase(),
    cell: (row) => (
      <span className="flex min-w-0 items-center gap-2.5">
        <BrandLogo brand={row.provider} size="sm" />
        <span className="flex min-w-0 items-baseline gap-2">
          <ProviderLink brand={row.provider} className="shrink-0 font-medium" />
          <span className="min-w-0 truncate text-[0.8125rem] text-muted" title={row.modelId}>
            {row.modelId}
          </span>
        </span>
        {row.primary ? <span className="shrink-0 text-[0.8125rem] font-semibold text-accent">List price</span> : null}
      </span>
    ),
  },
  money("input", "Input", 96, (row) => row.cost.input),
  money("output", "Output", 96, (row) => row.cost.output),
  money("cacheRead", "Cache read", 108, (row) => row.cost.cacheRead),
  money("cacheWrite", "Cache write", 112, (row) => row.cost.cacheWrite),
  money("reasoningPrice", "Reasoning price", 136, (row) => row.cost.reasoning),
  money("audioIn", "Audio in", 96, (row) => row.cost.inputAudio),
  money("audioOut", "Audio out", 100, (row) => row.cost.outputAudio),
  tokens("context", "Context", (row) => row.context),
  tokens("inputLimit", "Max input", (row) => row.inputLimit),
  tokens("outputLimit", "Max output", (row) => row.outputLimit),
  support("reasoning", "Reasoning", (row) => row.reasoning),
  support("tools", "Tool calling", (row) => row.toolCall),
  { ...support("json", "Structured output", (row) => row.structuredOutput), width: 144 },
  support("temperature", "Temperature", (row) => row.temperature),
  { key: "updated", label: "Updated", width: 120, align: "right", sort: (row) => row.lastUpdated, cell: (row) => <Text value={formatDate(row.lastUpdated)} quiet /> },
];

export function OfferingsTable({ packed }: { packed: Packed<OfferingRow> }) {
  const rows = useMemo(() => unpackRows(packed), [packed]);
  const [view, setView] = useState<(typeof VIEWS)[number]["id"]>("prices");
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const shown = useMemo(() => (needle ? rows.filter((row) => `${row.provider.name} ${row.modelId}`.toLowerCase().includes(needle)) : rows), [needle, rows]);
  const columns = useMemo(() => {
    const keys: readonly string[] | null = VIEWS.find((item) => item.id === view)?.keys ?? null;
    return keys ? COLUMNS.filter((column) => keys.includes(column.key)) : COLUMNS;
  }, [view]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
        {rows.length > 8 ? <SearchField value={query} onChange={setQuery} placeholder="Find a provider" label="Find a provider" className="w-full md:w-60" /> : <span />}
        <div className="flex gap-1 max-md:hidden" role="group" aria-label="Columns">
          {VIEWS.map((item) => (
            <button key={item.id} type="button" className="chip" aria-pressed={view === item.id} onClick={() => setView(item.id)}>
              {item.label}
            </button>
          ))}
        </div>
      </div>
      <SortedTable
        label="Providers of this model"
        rows={shown}
        columns={columns}
        resetKey={needle}
        noun="listings"
        pageSize={10}
        tie={byOrder}
        empty="No provider matches."
        rowKey={(row) => `${row.provider.id}-${row.modelId}-${row.order}`}
        mobile={(row) => (
          <div className="flex items-center gap-3 py-3">
            <BrandLogo brand={row.provider} size="md" />
            <span className="min-w-0 flex-1">
              <ProviderLink brand={row.provider} className="block truncate font-medium" />
              <span className="code block truncate text-muted">{row.modelId}</span>
            </span>
            <span className="num text-right">
              <span className="block font-medium">
                {formatPrice(row.cost.input)} / {formatPrice(row.cost.output)}
              </span>
              <span className="block text-[0.8125rem] text-muted">{formatTokens(row.context)} context</span>
            </span>
          </div>
        )}
      />
    </div>
  );
}
