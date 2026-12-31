"use client";

import Link from "@/components/link";
import { useMemo, useState, type ReactNode } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { SortedTable, type Column } from "@/components/data-table";
import { SearchField } from "@/components/filter-menu";
import { Icon } from "@/components/icons";
import { Score } from "@/components/score";
import { Flag, ModelName, Price, Text, Tokens } from "@/components/model-cells";
import { formatDate, formatPrice, formatTokens, labHref, modelHref, providerHref } from "@/lib/format";
import { unpackRows, type Packed } from "@/lib/pack";
import type { Brand, Cost } from "@/lib/types";

/* The labs list, the providers list, and the models of one provider. */

const count = (value: number) => <span className="num">{value.toLocaleString("en-US")}</span>;

function Name({ brand, href }: { brand: Brand; href: string }) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <BrandLogo brand={brand} size="sm" />
      <Link href={href} prefetch={false} className="truncate hover:text-primary">
        {brand.name}
      </Link>
    </span>
  );
}

function MobileEntry({ brand, href, sub, value, unit }: { brand: Brand; href: string; sub: ReactNode; value: number; unit: string }) {
  return (
    <Link href={href} prefetch={false} className="flex items-center gap-3 py-3">
      <BrandLogo brand={brand} size="md" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{brand.name}</span>
        <span className="block truncate text-[0.8125rem] text-muted">{sub}</span>
      </span>
      <span className="num text-right">
        <span className="block font-medium">{value.toLocaleString("en-US")}</span>
        <span className="block text-[0.8125rem] text-muted">{unit}</span>
      </span>
    </Link>
  );
}

export type LabRow = { id: string; name: string; logo: boolean; models: number; open: number; providers: number; topScore: number | null; topModel: { id: string; name: string } | null; cheapest: number | null; latest: { id: string; name: string; date: string | null } | null };

const labTie = (a: LabRow, b: LabRow) => b.providers - a.providers || b.models - a.models || a.name.localeCompare(b.name);

export function LabsTable({ packed }: { packed: Packed<LabRow> }) {
  const rows = useMemo(() => unpackRows(packed), [packed]);
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const shown = useMemo(() => (needle ? rows.filter((row) => `${row.name} ${row.id}`.toLowerCase().includes(needle)) : rows), [needle, rows]);
  const columns = useMemo<Column<LabRow>[]>(() => {
    const top = Math.max(1, ...rows.map((row) => row.topScore ?? 0));
    return [
      { key: "name", label: "Lab", width: 210, first: "asc", sort: (row) => row.name.toLowerCase(), cell: (row) => <Name brand={row} href={labHref(row.id)} /> },
      { key: "providers", label: "Served by", hint: "Providers that carry at least one of its models", width: 110, align: "right", sort: (row) => row.providers, cell: (row) => count(row.providers) },
      { key: "top", label: "Top score", hint: "Highest Intelligence Index among its models", width: 100, align: "right", sort: (row) => row.topScore, cell: (row) => <Score value={row.topScore} top={row.topScore === top} /> },
      { key: "topModel", label: "Best model", width: 200, first: "asc", sort: (row) => row.topModel?.name.toLowerCase() ?? null, cell: (row) => (row.topModel ? <Link href={modelHref(row.topModel.id)} prefetch={false} className="truncate text-ink-2 hover:text-link">{row.topModel.name}</Link> : <Text value="—" />) },
      { key: "cheapest", label: "Prices from", hint: "Lowest blended price among its tested models, per 1M tokens", width: 104, align: "right", first: "asc", sort: (row) => row.cheapest, cell: (row) => <Price value={row.cheapest} /> },
      { key: "models", label: "Models", width: 82, align: "right", sort: (row) => row.models, cell: (row) => count(row.models) },
      { key: "open", label: "Open weights", width: 124, align: "right", sort: (row) => row.open, cell: (row) => (row.open ? count(row.open) : <span className="text-faint">0</span>) },
      {
        key: "latest",
        label: "Latest model",
        width: 220,
        first: "asc",
        sort: (row) => row.latest?.name.toLowerCase() ?? null,
        cell: (row) =>
          row.latest ? (
            <Link href={modelHref(row.latest.id)} prefetch={false} className="truncate text-ink-2 hover:text-link">
              {row.latest.name}
            </Link>
          ) : (
            <Text value="—" />
          ),
      },
      { key: "date", label: "Released", width: 120, align: "right", sort: (row) => row.latest?.date ?? null, cell: (row) => <Text value={formatDate(row.latest?.date ?? null)} quiet /> },
    ];
  }, [rows]);

  return (
    <>
      <div className="flex pb-3">
        <SearchField value={query} onChange={setQuery} placeholder={`Find one of ${rows.length} labs`} label="Find a lab" className="w-full md:w-80" />
      </div>
      <SortedTable
        label="AI labs"
        rows={shown}
        columns={columns}
        defaultSort={{ key: "top", dir: "desc" }}
        resetKey={needle}
        noun="labs"
        tie={labTie}
        empty={`No lab matches “${query.trim()}”.`}
        rowKey={(row) => row.id}
        rowHref={(row) => labHref(row.id)}
        mobile={(row) => <MobileEntry brand={row} href={labHref(row.id)} value={row.models} unit={row.models === 1 ? "model" : "models"} sub={`${row.providers} providers${row.open ? `, ${row.open} open` : ""}`} />}
      />
    </>
  );
}

export type ProviderRow = { id: string; name: string; logo: boolean; models: number; labs: number; doc: string | null; npm: string | null; api: string | null; tested: number; cheapest: number };

const providerTie = (a: ProviderRow, b: ProviderRow) => b.models - a.models || a.name.localeCompare(b.name);

export function ProvidersTable({ packed }: { packed: Packed<ProviderRow> }) {
  const rows = useMemo(() => unpackRows(packed), [packed]);
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const shown = useMemo(() => (needle ? rows.filter((row) => `${row.name} ${row.id}`.toLowerCase().includes(needle)) : rows), [needle, rows]);
  const columns = useMemo<Column<ProviderRow>[]>(() => {
    return [
      { key: "name", label: "Provider", width: 230, first: "asc", sort: (row) => row.name.toLowerCase(), cell: (row) => <Name brand={row} href={providerHref(row.id)} /> },
      { key: "models", label: "Models", width: 100, align: "right", sort: (row) => row.models, cell: (row) => count(row.models) },
      { key: "labs", label: "Labs", width: 88, align: "right", sort: (row) => row.labs, cell: (row) => count(row.labs) },
      { key: "tested", label: "Tested models", hint: "Models it carries that have a published score", width: 118, align: "right", sort: (row) => row.tested, cell: (row) => (row.tested ? count(row.tested) : <span className="text-faint">0</span>) },
      { key: "cheapest", label: "Cheapest for", hint: "Tested models it sells at the lowest standard price", width: 112, align: "right", sort: (row) => row.cheapest, cell: (row) => (row.cheapest ? count(row.cheapest) : <span className="text-faint">0</span>) },
      { key: "npm", label: "npm package", width: 200, first: "asc", sort: (row) => row.npm, cell: (row) => (row.npm ? <span className="code truncate text-ink-2">{row.npm}</span> : <Text value="—" />) },
      { key: "api", label: "API address", width: 260, first: "asc", sort: (row) => row.api, cell: (row) => (row.api ? <span className="code truncate text-ink-2" title={row.api}>{row.api.replace(/^https?:\/\//, "")}</span> : <Text value="—" />) },
      {
        key: "doc",
        label: "Docs",
        width: 90,
        align: "right",
        cell: (row) =>
          row.doc ? (
            <a href={row.doc} rel="noopener" className="link inline-flex items-center gap-1" aria-label={`${row.name} documentation`}>
              Open <Icon name="external" size={12} />
            </a>
          ) : (
            <Text value="—" />
          ),
      },
    ];
  }, []);

  return (
    <>
      <div className="flex pb-3">
        <SearchField value={query} onChange={setQuery} placeholder={`Find one of ${rows.length} providers`} label="Find a provider" className="w-full md:w-80" />
      </div>
      <SortedTable
        label="AI model providers"
        rows={shown}
        columns={columns}
        defaultSort={{ key: "models", dir: "desc" }}
        resetKey={needle}
        noun="providers"
        tie={providerTie}
        empty={`No provider matches “${query.trim()}”.`}
        rowKey={(row) => row.id}
        rowHref={(row) => providerHref(row.id)}
        mobile={(row) => <MobileEntry brand={row} href={providerHref(row.id)} value={row.models} unit={row.models === 1 ? "model" : "models"} sub={`${row.labs} ${row.labs === 1 ? "lab" : "labs"}`} />}
      />
    </>
  );
}

export type CarriedRow = {
  id: string;
  name: string;
  lab: Brand;
  modelId: string;
  context: number | null;
  outputLimit: number | null;
  cost: Cost;
  reasoning: boolean | null;
  toolCall: boolean | null;
  structuredOutput: boolean | null;
  lastUpdated: string | null;
};

const carriedTie = (a: CarriedRow, b: CarriedRow) => a.name.localeCompare(b.name);
const flag = (value: boolean | null) => (value === null ? null : value ? 1 : 0);

const CARRIED: Column<CarriedRow>[] = [
  { key: "name", label: "Model", width: 260, first: "asc", sort: (row) => row.name.toLowerCase(), cell: (row) => <ModelName id={row.id} name={row.name} lab={row.lab} note={row.modelId} /> },
  { key: "input", label: "Input", width: 78, align: "right", first: "asc", sort: (row) => row.cost.input, cell: (row) => <Price value={row.cost.input} /> },
  { key: "output", label: "Output", width: 84, align: "right", first: "asc", sort: (row) => row.cost.output, cell: (row) => <Price value={row.cost.output} /> },
  { key: "cacheRead", label: "Cache read", width: 98, align: "right", first: "asc", sort: (row) => row.cost.cacheRead, cell: (row) => <Price value={row.cost.cacheRead} /> },
  { key: "cacheWrite", label: "Cache write", width: 102, align: "right", first: "asc", sort: (row) => row.cost.cacheWrite, cell: (row) => <Price value={row.cost.cacheWrite} /> },
  { key: "context", label: "Context", width: 84, align: "right", sort: (row) => row.context, cell: (row) => <Tokens value={row.context} /> },
  { key: "outputLimit", label: "Max output", width: 100, align: "right", sort: (row) => row.outputLimit, cell: (row) => <Tokens value={row.outputLimit} /> },
  { key: "reasoning", label: "Reasoning", width: 96, align: "center", sort: (row) => flag(row.reasoning), cell: (row) => <Flag value={row.reasoning} label="Reasoning" /> },
  { key: "tools", label: "Tools", width: 66, align: "center", sort: (row) => flag(row.toolCall), cell: (row) => <Flag value={row.toolCall} label="Tool calling" /> },
  { key: "json", label: "JSON", hint: "Structured output", width: 66, align: "center", sort: (row) => flag(row.structuredOutput), cell: (row) => <Flag value={row.structuredOutput} label="Structured output" /> },
  { key: "updated", label: "Updated", width: 116, align: "right", sort: (row) => row.lastUpdated, cell: (row) => <Text value={formatDate(row.lastUpdated)} quiet /> },
];

export function CarriedTable({ packed, provider }: { packed: Packed<CarriedRow>; provider: string }) {
  const rows = useMemo(() => unpackRows(packed), [packed]);
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const shown = useMemo(() => (needle ? rows.filter((row) => `${row.name} ${row.modelId} ${row.lab.name}`.toLowerCase().includes(needle)) : rows), [needle, rows]);
  return (
    <>
      <div className="flex pb-3">
        <SearchField value={query} onChange={setQuery} placeholder="Find a model" label={`Find a model on ${provider}`} className="w-full md:w-80" />
      </div>
      <SortedTable
        label={`Models on ${provider}`}
        rows={shown}
        columns={CARRIED}
        defaultSort={{ key: "updated", dir: "desc" }}
        resetKey={needle}
        noun="listings"
        tie={carriedTie}
        empty={`No model on ${provider} matches.`}
        rowKey={(row) => `${row.id}-${row.modelId}`}
        rowHref={(row) => modelHref(row.id)}
        mobile={(row) => (
          <Link href={modelHref(row.id)} prefetch={false} className="flex items-center gap-3 py-3">
            <BrandLogo brand={row.lab} size="md" />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{row.name}</span>
              <span className="code block truncate text-muted">{row.modelId}</span>
            </span>
            <span className="num text-right">
              <span className="block font-medium">
                {formatPrice(row.cost.input)} / {formatPrice(row.cost.output)}
              </span>
              <span className="block text-[0.8125rem] text-muted">{formatTokens(row.context)} context</span>
            </span>
          </Link>
        )}
      />
    </>
  );
}
