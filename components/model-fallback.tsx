"use client";

import Link from "@/components/link";
import { useEffect, useState } from "react";
import { CompareToggle } from "@/components/compare-tray";
import { CopyButton } from "@/components/copy-button";
import { CapabilityGrid, Section, SpecList } from "@/components/detail";
import { OfferingsTable, type OfferingRow } from "@/components/offerings-table";
import { PageIntro } from "@/components/page-intro";
import { formatDate, formatInteger, formatModalities, formatMonth, formatPrice, formatScore, formatTokens, labHref, niceName, typeLabel } from "@/lib/format";
import { unpack } from "@/lib/listings";
import { packRows, type Packed } from "@/lib/pack";
import type { RecordFile } from "@/lib/record";
import { load } from "@/lib/remote";
import { shardUrl } from "@/lib/shard";
import type { ApiRecord, Brand, Cost } from "@/lib/types";

/*
 * Static export caps the number of prebuilt model pages. Every other model lands here and is
 * drawn in the browser from a small file that holds its record, laid out like a prebuilt page.
 */

type State = { status: "loading" } | { status: "missing" } | { status: "ready"; model: ApiRecord; lab: Brand; listings: Packed<OfferingRow> };

const PRICE_ROWS: [keyof Cost, string][] = [
  ["input", "Input"],
  ["output", "Output"],
  ["reasoning", "Reasoning"],
  ["cacheRead", "Cache read"],
  ["cacheWrite", "Cache write"],
  ["inputAudio", "Audio input"],
  ["outputAudio", "Audio output"],
];

async function find(): Promise<State> {
  const id = decodeURIComponent(window.location.pathname.replace(/^\/models\//, "").replace(/\/+$/, ""));
  const record = (await load<RecordFile>(shardUrl(id)))[id];
  if (!record) return { status: "missing" };
  const { model, lab, providers } = record;
  const provider = (key: string): Brand => ({ id: key, name: niceName(providers[key] ?? key), logo: Boolean(providers[key]), unlisted: !providers[key] });
  return {
    status: "ready",
    model,
    lab: { id: model.lab, ...lab },
    listings: packRows(
      record.listings.map(unpack).map((item, order): OfferingRow => ({ ...item, provider: provider(item.providerId), order, primary: item.providerId === model.primary_provider && item.cost.input === (model.cost.input ?? null) && item.cost.output === (model.cost.output ?? null) })),
    ),
  };
}

export function ModelFallbackView() {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    let live = true;
    find()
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
        ["Intelligence Index", formatScore(model.benchmarks.intelligence ?? null)],
        ["Coding Index", formatScore(model.benchmarks.coding ?? null)],
        ["Design Arena", model.benchmarks.arena_elo == null ? "—" : Math.round(model.benchmarks.arena_elo).toLocaleString("en-US")],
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
            <OfferingsTable packed={listings} />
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
