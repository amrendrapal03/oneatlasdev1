import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BrandLogo } from "@/components/brand-logo";
import { CopyButton } from "@/components/copy-button";
import { Meter, Section, SpecList, Stat, YesNo } from "@/components/detail";
import { ModalityIcon } from "@/components/icons";
import { Crumbs, JsonLd } from "@/components/page-intro";
import { arenaBenchmarks, arenaKey, INDEX_BENCHMARKS } from "@/lib/benchmarks";
import { cn } from "@/lib/cn";
import {
  getModel,
  labBrand,
  listModels,
  offeringsFor,
  orderProviders,
  providerBrand,
} from "@/lib/data";
import {
  formatDate,
  formatInteger,
  formatModalities,
  formatMonth,
  formatPrice,
  formatScore,
  formatTokens,
  labHref,
  MODALITY_LABEL,
  modelHref,
  providerHref,
  typeLabel,
} from "@/lib/format";
import { formatBoardValue, positionsOf } from "@/lib/rankings";
import { site } from "@/lib/site";
import type { Cost, Model } from "@/lib/types";

type Params = { id: string[] };

function resolve(id: string[]) {
  return getModel(id.map((part) => decodeURIComponent(part)).join("/"));
}

export function generateStaticParams() {
  // Cap static detail pages to stay under Cloudflare Pages' 20,000-file limit
  // while keeping all 5,828 models in catalog, search, labs, providers & rankings.
  return listModels().slice(0, 1800).map((model) => ({ id: model.id.split("/") }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const model = resolve((await params).id);
  if (!model) return { title: "Model not found" };
  const lab = labBrand(model.lab);
  const price =
    model.cost.input !== null && model.cost.output !== null
      ? ` ${formatPrice(model.cost.input)} input and ${formatPrice(model.cost.output)} output per 1M tokens.`
      : "";
  return {
    title: `${model.name} by ${lab.name}: pricing, context, benchmarks`,
    description: `${model.name} from ${lab.name}. ${formatTokens(model.context)} context, ${formatTokens(model.outputLimit)} output.${price} Compare ${model.providers.length} providers.`,
    alternates: { canonical: modelHref(model.id) },
  };
}

const COST_ROWS: { key: keyof Cost; label: string }[] = [
  { key: "input", label: "Input" },
  { key: "output", label: "Output" },
  { key: "reasoning", label: "Reasoning" },
  { key: "cacheRead", label: "Cache read" },
  { key: "cacheWrite", label: "Cache write" },
  { key: "inputAudio", label: "Audio input" },
  { key: "outputAudio", label: "Audio output" },
];

export default async function ModelPage({ params }: { params: Promise<Params> }) {
  const model = resolve((await params).id);
  if (!model) notFound();

  const all = listModels();
  const lab = labBrand(model.lab);
  const offerings = offeringsFor(model.id);
  const meta = model.metadata;
  const positions = positionsOf(all, model.id);
  const siblings = all
    .filter((item) => item.id !== model.id && (item.family && item.family === model.family ? true : item.lab === model.lab))
    .sort((a, b) => Number(b.family === model.family) - Number(a.family === model.family) || (b.releaseDate ?? "").localeCompare(a.releaseDate ?? ""))
    .slice(0, 8);
  const arenaDefs = new Map(arenaBenchmarks(all).map((bench) => [bench.category, bench]));
  const providerIds = orderProviders(model);

  return (
    <article className="wrap-narrow py-6 md:py-8">
      <Crumbs
        items={[
          { href: "/", label: "Models" },
          { href: labHref(model.lab), label: lab.name },
          { label: model.name },
        ]}
      />

      <header className="mt-4 flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <BrandLogo brand={lab} size="xl" />
          <div className="min-w-0">
            <h1 className="title">{model.name}</h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <code className="mono truncate text-[0.8rem] text-muted">{model.id}</code>
              <CopyButton value={model.id} label="Copy id" />
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Link href={labHref(model.lab)} className="pill hover:border-ink">
                {lab.name}
              </Link>
              <span className="pill">{typeLabel(model.type)}</span>
              {model.openWeights ? <span className="pill pill-accent">Open weights</span> : <span className="pill">Closed weights</span>}
              {model.reasoning ? <span className="pill">Reasoning</span> : null}
              {model.toolCall ? <span className="pill">Tool call</span> : null}
              {model.structuredOutput ? <span className="pill">Structured output</span> : null}
              {model.status ? <span className="pill capitalize">{model.status}</span> : null}
            </div>
          </div>
        </div>
        <a href="#providers" className="inline-flex h-9 shrink-0 items-center gap-2 self-start rounded-lg bg-ink px-3.5 text-[0.82rem] font-medium text-on-ink hover:bg-ink-2">
          Compare {model.providers.length} providers
        </a>
      </header>

      {model.description || meta?.description ? (
        <div className="mt-5 max-w-3xl space-y-2 text-[0.92rem] leading-relaxed text-ink-2">
          {model.description ? <p>{model.description}</p> : null}
          {meta?.description && meta.description !== model.description ? <p className="text-muted">{meta.description}</p> : null}
        </div>
      ) : null}

      <div className="surface mt-6 grid grid-cols-2 divide-hairline max-md:[&>*:nth-child(n+3)]:border-t max-md:[&>*:nth-child(n+3)]:border-hairline md:grid-cols-6 md:divide-x">
        <Stat label="Context" value={formatTokens(model.context)} sub={model.context ? `${formatInteger(model.context)} tokens` : undefined} />
        <Stat label="Max output" value={formatTokens(model.outputLimit)} sub={model.outputLimit ? `${formatInteger(model.outputLimit)} tokens` : undefined} />
        <Stat label="Input" value={formatPrice(model.cost.input)} sub="per 1M tokens" />
        <Stat label="Output" value={formatPrice(model.cost.output)} sub="per 1M tokens" />
        <Stat label="Providers" value={String(model.providers.length)} sub={`${model.offeringCount} listings`} />
        <Stat
          label="Intelligence"
          value={formatScore(model.intelligence)}
          sub={model.intelligence !== null ? "Intelligence Index" : "Not yet scored"}
        />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-5">
          <Section title="Pricing" note={`USD per 1M tokens · listed by ${providerBrand(model.primaryProvider).name}`}>
            <PricingTable model={model} />
          </Section>

          <Section title="Capabilities">
            <div className="grid gap-px bg-hairline sm:grid-cols-2">
              <Capability label="Reasoning" value={model.reasoning} detail={model.reasoningOptions.join(" · ") || undefined} />
              <Capability label="Tool call" value={model.toolCall} />
              <Capability label="Structured output" value={model.structuredOutput} />
              <Capability label="Temperature" value={model.temperature} />
              <Capability label="Attachments" value={model.attachment} />
              <Capability
                label="Interleaved reasoning"
                value={model.interleaved === null ? false : true}
                detail={typeof model.interleaved === "string" ? `Field: ${model.interleaved}` : undefined}
              />
              <Capability label="Open weights" value={model.openWeights} />
              <Capability label="Moderated" value={meta?.moderated ?? null} />
            </div>
            <div className="grid gap-px border-t border-hairline bg-hairline sm:grid-cols-2">
              <ModalityBlock label="Input" list={model.input} />
              <ModalityBlock label="Output" list={model.output} />
            </div>
          </Section>

          <Section id="benchmarks" title="Benchmarks" note="Published scores and Design Arena Elo">
            {model.intelligence === null && model.coding === null && model.agentic === null && !meta?.arena.length ? (
              <p className="px-5 py-6 text-[0.86rem] text-muted">No published benchmark scores for this model yet.</p>
            ) : (
              <>
                <ul className="divide-y divide-hairline">
                  {INDEX_BENCHMARKS.map((bench) => {
                    const value =
                      bench.key === "intelligence" ? model.intelligence : bench.key === "coding" ? model.coding : bench.key === "agentic" ? model.agentic : model.arenaElo;
                    const position = positions.find((item) => item.board.key === (bench.key === "arena" ? "design" : bench.key));
                    return (
                      <li key={bench.key} className="grid grid-cols-[8.5rem_minmax(0,1fr)_4.5rem_5.5rem] items-center gap-4 px-4 py-3 md:px-5">
                        <Link href={`/benchmarks/${bench.key}/`} className="text-[0.84rem] font-medium hover:text-accent">
                          {bench.short}
                        </Link>
                        {value === null ? <span className="text-[0.78rem] text-faint">Not scored</span> : <Meter value={bench.unit === "elo" ? value - 1000 : value} max={bench.unit === "elo" ? 500 : 100} accent={position?.rank === 1} />}
                        <span className="num">{bench.unit === "elo" ? formatInteger(value === null ? null : Math.round(value)) : formatScore(value)}</span>
                        <span className="text-right text-[0.74rem] text-muted">{position ? `#${position.rank} of ${position.of}` : ""}</span>
                      </li>
                    );
                  })}
                </ul>
                {meta?.arena.length ? (
                  <div className="overflow-x-auto border-t border-hairline">
                    <table className="w-full min-w-[34rem] text-[0.82rem]">
                      <thead>
                        <tr className="text-left text-[0.72rem] text-muted">
                          <th className="px-5 py-2 font-medium">Design Arena category</th>
                          <th className="px-3 py-2 text-right font-medium">Elo</th>
                          <th className="px-3 py-2 text-right font-medium">Win rate</th>
                          <th className="px-5 py-2 text-right font-medium">Arena rank</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...meta.arena]
                          .sort((a, b) => (b.elo ?? 0) - (a.elo ?? 0))
                          .map((entry) => (
                            <tr key={entry.category} className="border-t border-hairline">
                              <td className="px-5 py-2">
                                <Link href={`/benchmarks/${arenaKey(entry.category)}/`} className="hover:text-accent">
                                  {arenaDefs.get(entry.category)?.short ?? entry.category}
                                </Link>
                              </td>
                              <td className="num px-3 py-2">{formatInteger(entry.elo)}</td>
                              <td className="num px-3 py-2">{entry.winRate === null ? "—" : `${entry.winRate.toFixed(1)}%`}</td>
                              <td className="num px-5 py-2">{entry.rank === null ? "—" : `#${entry.rank}`}</td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}
              </>
            )}
          </Section>

          {positions.length ? (
            <Section title="Rankings" note="Position on each OneAtlas leaderboard">
              <ul className="grid gap-px bg-hairline sm:grid-cols-3">
                {positions.map((position) => (
                  <li key={position.board.key} className="bg-surface">
                    <Link href={`/rankings/${position.board.key}/`} className="block px-4 py-3 hover:bg-hover md:px-5">
                      <p className="text-[0.74rem] text-muted">{position.board.label}</p>
                      <p className="mt-0.5 flex items-baseline gap-2">
                        <span className={cn("mono text-[1.1rem] font-medium tracking-[-0.03em]", position.rank === 1 && "text-accent")}>#{position.rank}</span>
                        <span className="text-[0.74rem] text-muted">of {position.of.toLocaleString("en-US")}</span>
                      </p>
                      <p className="mono mt-0.5 text-[0.74rem] text-ink-2">{formatBoardValue(position.board.format, position.value)}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}
        </div>

        <aside className="flex min-w-0 flex-col gap-5">
          <Section title="Details">
            <SpecList
              items={[
                { label: "Lab", value: <Link href={labHref(model.lab)} className="link">{lab.name}</Link> },
                { label: "Family", value: <span className="mono text-[0.78rem]">{model.family ?? "—"}</span> },
                { label: "Type", value: typeLabel(model.type) },
                { label: "Status", value: <span className="capitalize">{model.status ?? "Active"}</span> },
                { label: "Weights", value: model.openWeights === null ? "—" : model.openWeights ? "Open" : "Closed" },
                { label: "Knowledge", value: formatMonth(model.knowledge), hint: "Training data cutoff" },
                { label: "Released", value: formatDate(model.releaseDate) },
                { label: "Updated", value: formatDate(model.lastUpdated) },
                { label: "Context", value: formatInteger(model.context) },
                { label: "Input limit", value: formatInteger(model.inputLimit) },
                { label: "Output limit", value: formatInteger(model.outputLimit) },
              ]}
            />
          </Section>

          {meta ? (
            <Section title="API details">
              <SpecList
                items={[
                  { label: "First listed", value: formatDate(meta.created) },
                  { label: "Tokenizer", value: meta.tokenizer ?? "—" },
                  { label: "Instruct type", value: meta.instructType ?? "—" },
                  { label: "Modality", value: <span className="mono text-[0.76rem]">{meta.modality ?? "—"}</span> },
                  { label: "Max completion", value: formatInteger(meta.maxCompletion) },
                  { label: "Web search", value: meta.pricing.webSearch === null ? "—" : `$${meta.pricing.webSearch} per request` },
                  {
                    label: "Hugging Face",
                    value: meta.huggingFace ? (
                      <a href={`https://huggingface.co/${meta.huggingFace}`} className="link mono text-[0.76rem]" rel="noopener">
                        {meta.huggingFace}
                      </a>
                    ) : (
                      "—"
                    ),
                  },
                  ...(meta.expiration ? [{ label: "Expires", value: formatDate(meta.expiration) }] : []),
                ]}
              />
              {meta.supportedParameters.length ? (
                <div className="border-t border-hairline px-4 py-3 md:px-5">
                  <p className="text-[0.74rem] text-muted">Supported parameters</p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {meta.supportedParameters.map((param) => (
                      <code key={param} className="rounded-md bg-sunken px-1.5 py-0.5 font-mono text-[0.68rem] text-ink-2">
                        {param}
                      </code>
                    ))}
                  </div>
                </div>
              ) : null}
            </Section>
          ) : null}

          {siblings.length ? (
            <Section title={model.family ? "Same family and lab" : `More from ${lab.name}`}>
              <ul className="divide-y divide-hairline">
                {siblings.map((item) => (
                  <li key={item.id}>
                    <Link href={modelHref(item.id)} prefetch={true} className="flex items-center gap-3 px-4 py-2.5 hover:bg-hover md:px-5">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[0.84rem] font-medium">{item.name}</span>
                        <span className="block truncate text-[0.72rem] text-muted">
                          {formatTokens(item.context)} · {formatPrice(item.cost.input)} / {formatPrice(item.cost.output)}
                        </span>
                      </span>
                      <span className="text-[0.72rem] text-faint">{formatDate(item.releaseDate)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}
        </aside>
      </div>

      <Section
        id="providers"
        title={`Providers · ${model.providers.length}`}
        note={`${offerings.length} listings`}
        className="mt-5"
      >
        <div className="flex flex-wrap gap-1.5 border-b border-hairline px-4 py-3 md:px-5">
          {providerIds.map((id) => {
            const brand = providerBrand(id);
            return (
              <Link key={id} href={providerHref(id)} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2 py-1 text-[0.76rem] hover:border-ink">
                <BrandLogo brand={brand} size="xs" />
                {brand.name}
              </Link>
            );
          })}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[78rem] text-[0.8rem]">
            <thead>
              <tr className="bg-canvas text-left text-[0.7rem] text-muted">
                {[
                  "Provider",
                  "Model ID",
                  "Context",
                  "Input limit",
                  "Output",
                  "Input $",
                  "Output $",
                  "Reasoning $",
                  "Cache read",
                  "Cache write",
                  "Audio in",
                  "Audio out",
                  "Reasoning",
                  "Tools",
                  "Structured",
                  "Temp.",
                  "Updated",
                ].map((label, index) => (
                  <th key={label} className={cn("px-3 py-2 font-medium whitespace-nowrap first:pl-5", index >= 2 && index <= 11 && "text-right")}>
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {offerings.map((offering) => {
                const brand = providerBrand(offering.providerId);
                return (
                  <tr key={`${offering.providerId}-${offering.modelId}`} className="border-t border-hairline hover:bg-hover">
                    <td className="py-2 pr-3 pl-5">
                      <Link href={providerHref(offering.providerId)} className="inline-flex items-center gap-2 whitespace-nowrap hover:text-accent">
                        <BrandLogo brand={brand} size="xs" />
                        {brand.name}
                      </Link>
                    </td>
                    <td className="max-w-[16rem] truncate px-3 py-2 font-mono text-[0.72rem] text-ink-2" title={offering.modelId}>
                      {offering.modelId}
                    </td>
                    <td className="num px-3 py-2">{formatTokens(offering.context)}</td>
                    <td className="num px-3 py-2 text-muted">{formatTokens(offering.inputLimit)}</td>
                    <td className="num px-3 py-2">{formatTokens(offering.outputLimit)}</td>
                    <td className="num px-3 py-2">{formatPrice(offering.cost.input)}</td>
                    <td className="num px-3 py-2">{formatPrice(offering.cost.output)}</td>
                    <td className="num px-3 py-2 text-muted">{formatPrice(offering.cost.reasoning)}</td>
                    <td className="num px-3 py-2 text-muted">{formatPrice(offering.cost.cacheRead)}</td>
                    <td className="num px-3 py-2 text-muted">{formatPrice(offering.cost.cacheWrite)}</td>
                    <td className="num px-3 py-2 text-muted">{formatPrice(offering.cost.inputAudio)}</td>
                    <td className="num px-3 py-2 text-muted">{formatPrice(offering.cost.outputAudio)}</td>
                    <td className="px-3 py-2"><YesNo value={offering.reasoning} /></td>
                    <td className="px-3 py-2"><YesNo value={offering.toolCall} /></td>
                    <td className="px-3 py-2"><YesNo value={offering.structuredOutput} /></td>
                    <td className="px-3 py-2"><YesNo value={offering.temperature} /></td>
                    <td className="px-3 py-2 whitespace-nowrap text-muted">{formatDate(offering.lastUpdated)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Models", item: `${site.url}/` },
            { "@type": "ListItem", position: 2, name: lab.name, item: `${site.url}${labHref(model.lab)}` },
            { "@type": "ListItem", position: 3, name: model.name, item: `${site.url}${modelHref(model.id)}` },
          ],
        }}
      />
    </article>
  );
}

function PricingTable({ model }: { model: Model }) {
  const rows = COST_ROWS.filter((row) => model.cost[row.key] !== null || model.over200k?.[row.key] != null);
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[28rem] text-[0.84rem]">
        <thead>
          <tr className="text-left text-[0.72rem] text-muted">
            <th className="px-5 py-2 font-medium">Token type</th>
            <th className="px-3 py-2 text-right font-medium">Standard</th>
            {model.over200k ? <th className="px-3 py-2 text-right font-medium">Over 200K context</th> : null}
            {model.modes.map((mode) => (
              <th key={mode.name} className="px-3 py-2 text-right font-medium capitalize">
                {mode.name} mode
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(rows.length ? rows : COST_ROWS.slice(0, 2)).map((row) => (
            <tr key={row.key} className="border-t border-hairline">
              <td className="px-5 py-2.5">{row.label}</td>
              <td className="num px-3 py-2.5 font-medium">{formatPrice(model.cost[row.key])}</td>
              {model.over200k ? <td className="num px-3 py-2.5">{formatPrice(model.over200k[row.key])}</td> : null}
              {model.modes.map((mode) => (
                <td key={mode.name} className="num px-3 py-2.5">
                  {row.key === "input" ? formatPrice(mode.input) : row.key === "output" ? formatPrice(mode.output) : "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {model.tiers.length || model.lowestInput !== null ? (
        <p className="border-t border-hairline px-5 py-2.5 text-[0.76rem] text-muted">
          {model.tiers.map((tier) => `Above ${formatTokens(tier.size)} context: ${formatPrice(tier.input)} in, ${formatPrice(tier.output)} out.`).join(" ")}
          {model.lowestInput !== null ? ` Lowest input price across providers: ${formatPrice(model.lowestInput)}.` : ""}
        </p>
      ) : null}
    </div>
  );
}

function Capability({ label, value, detail }: { label: string; value: boolean | null; detail?: string }) {
  return (
    <div className="bg-surface px-4 py-3 md:px-5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[0.84rem]">{label}</span>
        <YesNo value={value} />
      </div>
      {detail ? <p className="mt-1 text-[0.74rem] text-muted">{detail}</p> : null}
    </div>
  );
}

function ModalityBlock({ label, list }: { label: string; list: string[] }) {
  return (
    <div className="bg-surface px-4 py-3 md:px-5">
      <p className="text-[0.74rem] text-muted">{label}</p>
      <div className="mt-2 flex flex-wrap gap-1.5" aria-label={formatModalities(list)}>
        {list.length === 0 ? <span className="text-faint">—</span> : null}
        {list.map((kind) => (
          <span key={kind} className="inline-flex items-center gap-1.5 rounded-lg bg-sunken px-2 py-1 text-[0.78rem] text-ink-2">
            <ModalityIcon kind={kind} />
            {MODALITY_LABEL[kind] ?? kind}
          </span>
        ))}
      </div>
    </div>
  );
}
