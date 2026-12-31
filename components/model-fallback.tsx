"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CompareToggle } from "@/components/compare-tray";
import { CopyButton } from "@/components/copy-button";
import { CapabilityGrid, Section, SpecList } from "@/components/detail";
import { OfferingsTable, type OfferingRow } from "@/components/offerings-table";
import { PageIntro } from "@/components/page-intro";
import { formatDate, formatInteger, formatModalities, formatMonth, formatPrice, formatScore, formatTokens, labHref, niceName, typeLabel } from "@/lib/format";
import { unpack, type ListingFile } from "@/lib/listings";
import type { Brand, Cost } from "@/lib/types";

/*
 * Static export caps the number of prebuilt model pages. Every other model lands here and is
 * drawn in the browser from the public directory file, laid out like a prebuilt page.
 */

type DirectoryModel = {
  id: string;
  name: string;
  lab: string;
  family: string | null;
  description: string | null;
  type: string;
  status: string;
  open_weights: boolean | null;
  reasoning: boolean | null;
  tool_call: boolean | null;
  structured_output: boolean | null;
  temperature?: boolean | null;
  attachment?: boolean | null;
  modalities: { input: string[]; output: string[] };
  limit: { context: number | null; input: number | null; output: number | null };
  cost: Partial<Cost>;
  benchmarks?: { intelligence: number | null; coding: number | null; arena_elo: number | null };
  primary_provider?: string;
  providers: string[];
  offering_count: number;
  release_date: string | null;
  last_updated: string | null;
  knowledge: string | null;
};

type Directory = {
  labs: { id: string; name: string; logo: boolean }[];
  providers: Record<string, { id: string; name: string }>;
  models: Record<string, DirectoryModel>;
};

type State = { status: "loading" } | { status: "missing" } | { status: "ready"; model: DirectoryModel; lab: Brand; listings: OfferingRow[] };

const PRICE_ROWS: [keyof Cost, string][] = [
  ["input", "Input"],
  ["output", "Output"],
  ["reasoning", "Reasoning"],
  ["cacheRead", "Cache read"],
  ["cacheWrite", "Cache write"],
  ["inputAudio", "Audio input"],
  ["outputAudio", "Audio output"],
];

async function load(): Promise<State> {
  const id = decodeURIComponent(window.location.pathname.replace(/^\/models\//, "").replace(/\/+$/, ""));
  const [directory, listings] = await Promise.all([
    fetch("/v1/directory.json").then((response) => response.json() as Promise<Directory>),
    // Older deployments may not have this file; the page still works without it.
    fetch("/listings.json").then((response) => (response.ok ? (response.json() as Promise<ListingFile>) : {})).catch((): ListingFile => ({})),
  ]);
  const model = directory.models?.[id];
  if (!model) return { status: "missing" };
  const lab = directory.labs.find((item) => item.id === model.lab);
  const provider = (key: string): Brand => ({ id: key, name: niceName(directory.providers[key]?.name ?? key), logo: Boolean(directory.providers[key]), unlisted: !directory.providers[key] });
  const blank: Cost = { input: null, output: null, reasoning: null, cacheRead: null, cacheWrite: null, inputAudio: null, outputAudio: null };
  const packed = (listings as ListingFile)[id];
  return {
    status: "ready",
    model,
    lab: { id: model.lab, name: niceName(lab?.name ?? model.lab), logo: lab?.logo ?? false },
    listings: packed
      ? packed.map(unpack).map((item, order) => ({ ...item, provider: provider(item.providerId), order, primary: item.providerId === model.primary_provider && item.cost.input === (model.cost.input ?? null) && item.cost.output === (model.cost.output ?? null) }))
      : model.providers.map((key, order) => ({ provider: provider(key), order, primary: false, modelId: model.id, context: null, inputLimit: null, outputLimit: null, cost: blank, reasoning: null, toolCall: null, structuredOutput: null, temperature: null, lastUpdated: null })),
  };
}

export function ModelFallbackView() {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    let live = true;
    load()
      .catch((): State => ({ status: "missing" }))
      .then((next) => {
        if (live) setState(next);
      });
    return () => {
      live = false;
    };
  }, []);

  if (state.status === "loading") {
    return (
      <div className="wrap pt-6" role="status" aria-label="Loading model">
        <div className="mt-10 flex items-center gap-5">
          <span className="size-16 bg-container" />
          <span className="h-9 w-72 max-w-[60vw] bg-container" />
        </div>
        <div className="mt-8 h-24 bg-container" />
        <div className="mt-8 h-64 bg-container" />
      </div>
    );
  }

  if (state.status === "missing") {
    return (
      <div className="wrap py-10">
        <h1 className="page-title">This model isn’t in the catalog</h1>
        <p className="mt-2 max-w-md text-ink-2">It may have been renamed or retired. Search with ⌘K, or start from the full list.</p>
        <Link href="/models/" className="btn btn-primary mt-6">
          Browse all models
        </Link>
      </div>
    );
  }

  const { model, lab, listings } = state;
  const prices = PRICE_ROWS.filter(([key]) => model.cost[key] != null);
  const scores: [string, string][] = model.benchmarks
    ? [
        ["Intelligence Index", formatScore(model.benchmarks.intelligence)],
        ["Coding Index", formatScore(model.benchmarks.coding)],
        ["Design Arena", model.benchmarks.arena_elo === null ? "—" : Math.round(model.benchmarks.arena_elo).toLocaleString("en-US")],
      ]
    : [];

  const facts: [string, string][] = [
    ["Input per 1M", formatPrice(model.cost.input ?? null)],
    ["Output per 1M", formatPrice(model.cost.output ?? null)],
    ["Context", formatTokens(model.limit.context)],
    ["Max output", formatTokens(model.limit.output)],
    ["Providers", String(model.providers.length)],
  ];

  return (
    <article className="wrap">
      <PageIntro
        crumbs={[{ href: "/models/", label: "Models" }, { href: labHref(model.lab), label: lab.name }, { label: model.name }]}
        title={model.name}
        description={
          <>
            {model.description ? <span className="block text-white">{model.description}</span> : null}
            <span className="mt-0.5 block text-[0.875rem]">
              By{" "}
              <Link href={labHref(model.lab)} className="link">
                {lab.name}
              </Link>
              {model.release_date ? `, released ${formatDate(model.release_date)}` : ""}
              {model.open_weights ? ", open weights" : ""}
            </span>
          </>
        }
        aside={<CompareToggle full pick={{ id: model.id, name: model.name, lab }} />}
      >
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-t border-[var(--band-line)] py-4 sm:grid-cols-5">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt className="text-[0.8125rem] text-[var(--band-soft)]">{label}</dt>
              <dd className="text-[1.375rem] leading-tight font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      </PageIntro>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-9 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="flex min-w-0 flex-col gap-9">
          <Section id="providers" title="Where to buy it">
            <OfferingsTable rows={listings} />
          </Section>
          <Section id="pricing" title="Prices" note="USD per 1M tokens">
            {prices.length ? <SpecList items={prices.map(([key, label]) => ({ label, value: <span className="font-semibold">{formatPrice(model.cost[key] ?? null)}</span> }))} /> : <p className="text-ink-2">No price has been published for this model.</p>}
          </Section>
          <Section id="capabilities" title="What it can do" note={`Reads ${formatModalities(model.modalities.input)}. Returns ${formatModalities(model.modalities.output)}.`}>
            <CapabilityGrid
              items={[
                { label: "Reasoning", value: model.reasoning },
                { label: "Tool calling", value: model.tool_call },
                { label: "Structured output", value: model.structured_output },
                { label: "Temperature control", value: model.temperature ?? null },
                { label: "File attachments", value: model.attachment ?? null },
                { label: "Open weights", value: model.open_weights },
              ]}
            />
          </Section>
        </div>
        <aside className="flex min-w-0 flex-col gap-7 text-[0.875rem]">
          <p className="flex min-w-0 items-center justify-between gap-2">
            <code className="code min-w-0 truncate" title={model.id}>
              {model.id}
            </code>
            <CopyButton value={model.id} label="Copy ID" />
          </p>
          <Section title="Details">
            <SpecList
              items={[
                { label: "Family", value: model.family ?? "—" },
                { label: "Type", value: typeLabel(model.type) },
                { label: "Status", value: <span className="capitalize">{model.status ?? "Active"}</span> },
                { label: "Knowledge", value: formatMonth(model.knowledge) },
                { label: "Released", value: formatDate(model.release_date) },
                { label: "Updated", value: formatDate(model.last_updated) },
                { label: "Context", value: formatInteger(model.limit.context) },
                { label: "Max input", value: formatInteger(model.limit.input) },
                { label: "Max output", value: formatInteger(model.limit.output) },
              ]}
            />
          </Section>
          {scores.some(([, value]) => value !== "—") ? (
            <Section id="benchmarks" title="Test results">
              <SpecList items={scores.map(([label, value]) => ({ label, value }))} />
            </Section>
          ) : null}
        </aside>
      </div>
    </article>
  );
}
