import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import { BrandLogo } from "@/components/brand-logo";
import { CompareToggle } from "@/components/compare-tray";
import { Connect, type Connection } from "@/components/connect";
import { CopyButton } from "@/components/copy-button";
import { CapabilityGrid, Section, SpecList } from "@/components/detail";
import { Icon } from "@/components/icons";
import { OfferingsTable, type OfferingRow } from "@/components/offerings-table";
import { JsonLd, PageIntro } from "@/components/page-intro";
import { Alternatives } from "@/components/alternatives";
import { arenaBenchmarks, arenaKey, DOMAIN_BENCHMARKS, INDEX_BENCHMARKS, scoreOf, type Benchmark } from "@/lib/benchmarks";
import { cn } from "@/lib/cn";
import { PREBUILT } from "@/lib/listings";
import { getModel, getProvider, labBrand, listModels, offeringsFor, orderProviders, providerBrand } from "@/lib/data";
import {
  formatDate,
  formatInteger,
  formatModalities,
  formatMonth,
  formatPrice,
  formatTokens,
  labHref,
  modelHref,
  typeLabel,
} from "@/lib/format";
import { packRows } from "@/lib/pack";
import { slim } from "@/lib/slim";
import { factsFor } from "@/lib/facts";
import { boardHref, formatBoardValue, positionsOf } from "@/lib/rankings";
import { site } from "@/lib/site";
import type { Cost, Model } from "@/lib/types";
import { buildVerdict, fieldFor, scoreText, TESTS } from "@/lib/verdict";
import { pickModels } from "@/lib/pick-data";
import { compareHref } from "@/lib/compare-href";

type Params = { id: string[] };

function resolve(id: string[]) {
  return getModel(id.map((part) => decodeURIComponent(part)).join("/"));
}

export function generateStaticParams() {
  // Cap static detail pages to stay under Cloudflare Pages' 20,000-file limit
  // while keeping all 5,828 models in catalog, search, labs, providers & rankings.
  return listModels().slice(0, PREBUILT).map((model) => ({ id: model.id.split("/") }));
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

const PUBLISHER: Record<string, string> = { "Artificial Analysis": "https://artificialanalysis.ai/", "Design Arena": "https://www.designarena.ai/" };

/** Who published a score, so nobody has to take the number on trust. */
function Source({ bench, from }: { bench: Benchmark; from: string | null }) {
  const href = from ?? PUBLISHER[bench.source];
  if (!href) return <span className="text-muted">Not recorded</span>;
  const label = from ? new URL(from).hostname.replace(/^www\./, "") : bench.source;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="link">
      {label}
    </a>
  );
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
  const meta = model.metadata;
  const known = factsFor(model);
  const positions = positionsOf(all, model.id);
  const siblings = all
    .filter((item) => item.id !== model.id && (item.family && item.family === model.family ? true : item.lab === model.lab))
    .sort((a, b) => Number(b.family === model.family) - Number(a.family === model.family) || (b.releaseDate ?? "").localeCompare(a.releaseDate ?? ""))
    .slice(0, 8);

  // The lab's own API first, then the providers that carry the most models.
  const order = new Map(orderProviders(model).map((id, index) => [id, index]));
  const offerings: OfferingRow[] = offeringsFor(model.id)
    .map((offering) => ({ offering, at: order.get(offering.providerId) ?? order.size }))
    .sort((a, b) => a.at - b.at)
    .map(({ offering }, index) => ({
      provider: providerBrand(offering.providerId),
      order: index,
      primary: offering.providerId === model.primaryProvider && offering.cost.input === model.cost.input && offering.cost.output === model.cost.output,
      modelId: offering.modelId,
      context: offering.context,
      inputLimit: offering.inputLimit,
      outputLimit: offering.outputLimit,
      cost: offering.cost,
      reasoning: offering.reasoning,
      toolCall: offering.toolCall,
      structuredOutput: offering.structuredOutput,
      temperature: offering.temperature,
      lastUpdated: offering.lastUpdated,
    }));

  // The catalog price is not always the lab's own. When it differs, say what the lab charges.
  const own = offerings.filter((row) => row.provider.id === model.primaryProvider && row.cost.input !== null);
  const listed = own.some((row) => row.primary);
  const ownPrice = listed ? null : (own.find((row) => !row.modelId.includes(":")) ?? own[0] ?? null);
  const primaryName = providerBrand(model.primaryProvider).name;

  const domains = DOMAIN_BENCHMARKS.map((bench) => ({ bench, value: scoreOf(model, bench.key) })).filter((item): item is { bench: (typeof DOMAIN_BENCHMARKS)[number]; value: number } => item.value !== null);
  const arena = [...(meta?.arena ?? [])].sort((a, b) => (b.elo ?? 0) - (a.elo ?? 0));
  const arenaDefs = new Map(arenaBenchmarks(all).map((bench) => [bench.category, bench]));
  const indexes = INDEX_BENCHMARKS.map((bench) => ({ bench, value: scoreOf(model, bench.key), position: positions.find((item) => item.board.key === (bench.key === "arena" ? "design" : bench.key)) }));
  const scored = indexes.some((item) => item.value !== null) || domains.length > 0 || arena.length > 0;
  const verdict = buildVerdict(pickModels(), model.id);
  const tested = [...indexes, ...domains].filter((item) => item.value !== null).length;
  // The quality boards repeat the test scores, so the second table keeps to everything else.
  const places = positions.filter((position) => !["intelligence", "coding", "agents", "design"].includes(position.board.key));

  // Providers with a public address that speak the OpenAI chat format, one listing each.
  const connections: Connection[] = [];
  for (const row of model.type === "text" ? offerings : []) {
    const provider = getProvider(row.provider.id);
    const compatible = provider?.npm === "@ai-sdk/openai-compatible" || provider?.id === "openrouter";
    if (!provider?.api || !compatible || !provider.env[0] || provider.api.includes("$") || row.modelId.endsWith(":batch")) continue;
    if (connections.some((item) => item.provider.id === provider.id)) continue;
    connections.push({ provider: row.provider, api: provider.api, env: provider.env[0], modelId: row.modelId });
    if (connections.length === 5) break;
  }

  const facts: [string, string][] = [
    [verdict ? verdict.job.test : "Score", verdict ? scoreText(verdict.score, verdict.job.elo) : "Not tested"],
    ["Input per 1M", formatPrice(model.cost.input)],
    ["Output per 1M", formatPrice(model.cost.output)],
    ["Context", formatTokens(model.context)],
    ["Max output", formatTokens(model.outputLimit)],
    ["Providers", String(model.providers.length)],
    ["Tested on", `${tested} of ${TESTS}`],
  ];

  return (
    <article className="wrap">
      <PageIntro
        crumbs={[
          { href: "/models/", label: "Models" },
          { href: labHref(model.lab), label: lab.name },
          { label: model.name },
        ]}
        title={model.name}
        description={
          <>
            <span className="block text-[1.0625rem] text-white">{verdict ? verdict.headline : "No published scores yet, so judge this one on price, limits, and a trial of your own."}</span>
            <span className="mt-0.5 block text-[0.875rem]">
              By{" "}
              <Link href={labHref(model.lab)} className="link">
                {lab.name}
              </Link>
              {model.releaseDate ? `, released ${formatDate(model.releaseDate)}` : ""}
              {model.openWeights ? ", open weights" : ""}
              {model.status ? `, ${model.status}` : ""}
            </span>
          </>
        }
        aside={<CompareToggle full pick={{ id: model.id, name: model.name, lab }} />}
      >
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-t border-[var(--band-line)] py-4 sm:grid-cols-4 lg:grid-cols-7">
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
          {verdict ? (
            <Section id="cost" title="What to weigh it against" note={<Link href={compareHref([model.id, ...verdict.alternatives.slice(0, 3).map((item) => item.model.id)])} className="link">Compare in detail</Link>}>
              <Alternatives subject={verdict.subject} alternatives={verdict.alternatives} job={verdict.job} field={slim(fieldFor(pickModels(), verdict.job))} />
            </Section>
          ) : null}

          <Section id="providers" title="Where to buy it" note={known.low && known.high && known.high.blended > known.low.blended ? `Blended price runs from ${formatPrice(known.low.blended)} to ${formatPrice(known.high.blended)}` : model.lowestInput !== null ? `Lowest input price: ${formatPrice(model.lowestInput)}` : undefined}>
            <OfferingsTable packed={packRows(offerings)} />
          </Section>

          <div className={cn("grid gap-x-10 gap-y-9 [&>*]:min-w-0", connections.length > 0 && model.modes.length + (model.over200k ? 1 : 0) < 3 && "xl:grid-cols-2")}>
            <Section id="pricing" title="Prices" note={listed ? `USD per 1M, as listed by ${primaryName}` : "Catalog price, USD per 1M"}>
              <PricingTable model={model} />
              {known.batch ? (
                <p className="mt-3 text-ink-2">
                  Jobs that can wait cost {formatPrice(known.batch.input)} input and {formatPrice(known.batch.output)} output in batch, through {providerBrand(known.batch.provider).name}.
                </p>
              ) : null}
          {ownPrice ? (
                <p className="mt-3 text-ink-2">
                  {ownPrice.cost.input === 0 && ownPrice.cost.output === 0
                    ? `${primaryName}’s own API lists this model as free.`
                    : `${primaryName}’s own API lists ${formatPrice(ownPrice.cost.input)} input and ${formatPrice(ownPrice.cost.output)} output.`}{" "}
                  See every listing above.
                </p>
              ) : null}
            </Section>
            {connections.length ? (
              <Section id="connect" title="Call it" note="Set your key, then paste">
                <Connect connections={connections} />
              </Section>
            ) : null}
          </div>

          <div className="grid gap-x-10 gap-y-9 [&>*]:min-w-0 xl:grid-cols-2">
            <Section id="benchmarks" title="Test results" note={scored ? `Published on ${tested} of ${TESTS} tests` : undefined}>
              {scored ? (
                <div className="overflow-x-auto">
                <table className="plain">
                  <thead>
                    <tr>
                      <th>Test</th>
                      <th className="r">Score</th>
                      <th className="r">Place</th>
                      <th>Source</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ...indexes.filter((item) => item.value !== null).map(({ bench, value, position }) => ({ bench, value, place: position ? `${position.rank} of ${position.of}` : "—" })),
                      ...domains.map(({ bench, value }) => {
                        const field = all.map((item) => scoreOf(item, bench.key)).filter((item) => item !== null);
                        return { bench, value, place: `${field.filter((item) => item > value).length + 1} of ${field.length}` };
                      }),
                    ].map(({ bench, value, place }) => (
                      <tr key={bench.key}>
                        <td>
                          <Link href={`/benchmarks/${bench.key}/`} className="link">
                            {bench.label}
                          </Link>
                        </td>
                        <td className="font-medium r">{scoreText(value, bench.unit === "elo")}</td>
                        <td className="r text-ink-2">{place}</td>
                        <td>
                          <Source bench={bench} from={meta?.evidence?.[bench.key]?.source ?? null} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              ) : (
                <p className="text-ink-2">Nobody has published a score for this model yet.</p>
              )}
            </Section>
            {places.length ? (
              <Section id="rankings" title="Price, size, and reach" note="Place among all models">
              <table className="plain">
                <thead>
                  <tr>
                    <th>Board</th>
                    <th className="r">Value</th>
                    <th className="r">Place</th>
                  </tr>
                </thead>
                <tbody>
                  {places.map((position) => (
                    <tr key={position.board.key}>
                      <td>
                        <Link href={boardHref(position.board.key)} className="link">
                          {position.board.label}
                        </Link>
                      </td>
                      <td className="r">{formatBoardValue(position.board.format, position.value)}</td>
                      <td className="r text-ink-2">
                        {position.rank.toLocaleString("en-US")} of {position.of.toLocaleString("en-US")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </Section>
            ) : null}
          </div>

          {arena.length ? (
            <details className="bg-surface px-4 py-3">
              <summary className="font-semibold">Design Arena, {arena.length} categories</summary>
              <div className="mt-2 overflow-x-auto">
                      <table className="plain">
                        <thead>
                          <tr>
                            <th>Category</th>
                            <th className="r">Elo</th>
                            <th className="r">Win rate</th>
                            <th className="r">Arena rank</th>
                          </tr>
                        </thead>
                        <tbody>
                          {arena.map((entry) => (
                            <tr key={entry.category}>
                              <td>
                                <Link href={`/benchmarks/${arenaKey(entry.category)}/`} className="link">
                                  {arenaDefs.get(entry.category)?.short ?? entry.category}
                                </Link>
                              </td>
                              <td className="r font-medium">{formatInteger(entry.elo)}</td>
                              <td className="r">{entry.winRate === null ? "—" : `${entry.winRate.toFixed(1)}%`}</td>
                              <td className="r">{entry.rank === null ? "—" : `#${entry.rank}`}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
              </div>
            </details>
          ) : null}

          <Section id="capabilities" title="What it can do" note={`Reads ${formatModalities(model.input)}. Returns ${formatModalities(model.output)}.`}>
            <CapabilityGrid
              items={[
                { label: "Reasoning", value: model.reasoning, detail: model.reasoningOptions.length ? `Levels: ${model.reasoningOptions.join(", ")}` : undefined },
                { label: "Tool calling", value: model.toolCall },
                { label: "Structured output", value: model.structuredOutput },
                { label: "Temperature control", value: model.temperature },
                { label: "File attachments", value: model.attachment },
                { label: "Interleaved reasoning", value: model.interleaved !== null, detail: typeof model.interleaved === "string" ? `Field: ${model.interleaved}` : undefined },
                { label: "Open weights", value: model.openWeights },
                { label: "Moderated", value: meta?.moderated ?? null },
              ]}
            />
          </Section>
        </div>

        <aside className="flex min-w-0 flex-col gap-7 text-[0.875rem]">
          <div>
            <p className="flex min-w-0 items-center justify-between gap-2">
              <code className="code min-w-0 truncate" title={model.id}>
                {model.id}
              </code>
              <CopyButton value={model.id} label="Copy ID" />
            </p>
            {model.description ? <p className="mt-2 text-[0.9375rem] text-ink-2">{model.description}</p> : null}
            {meta?.description && meta.description !== model.description ? <p className="mt-2 text-[0.9375rem] text-ink-2">{meta.description}</p> : null}
          </div>
          <Section title="Details">
            <SpecList
              items={[
                { label: "Family", value: model.family ?? "—" },
                { label: "Type", value: typeLabel(model.type) },
                { label: "Status", value: <span className="capitalize">{model.status ?? "Active"}</span> },
                { label: "Weights", value: model.openWeights === null ? "—" : model.openWeights ? "Open" : "Closed" },
                { label: "License", value: meta?.license ?? "—" },
                { label: "Knowledge", value: formatMonth(model.knowledge), hint: "Training data cutoff" },
                { label: "Released", value: formatDate(model.releaseDate) },
                { label: "Updated", value: formatDate(model.lastUpdated) },
                { label: "Context", value: formatInteger(model.context) },
                { label: "Max input", value: formatInteger(model.inputLimit) },
                { label: "Max output", value: formatInteger(model.outputLimit) },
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
                  { label: "Modality", value: meta.modality ?? "—" },
                  { label: "Max completion", value: formatInteger(meta.maxCompletion) },
                  { label: "Web search", value: meta.pricing.webSearch === null ? "—" : `$${meta.pricing.webSearch} per request` },
                  {
                    label: "Hugging Face",
                    value: meta.huggingFace ? (
                      <a href={`https://huggingface.co/${meta.huggingFace}`} className="link inline-flex items-center gap-1 break-all" rel="noopener">
                        {meta.huggingFace}
                        <Icon name="external" size={12} />
                      </a>
                    ) : (
                      "—"
                    ),
                  },
                  ...(meta.expiration ? [{ label: "Expires", value: formatDate(meta.expiration) }] : []),
                ]}
              />
              {meta.supportedParameters.length ? (
                <div className="mt-4">
                  <h3 className="text-muted">Supported parameters</h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {meta.supportedParameters.map((param) => (
                      <code key={param} className="bg-container px-1.5 py-0.5 font-mono text-[0.75rem] text-ink-2">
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
              <ul>
                {siblings.map((item) => (
                  <li key={item.id}>
                    <Link href={modelHref(item.id)} prefetch={false} className="flex items-center gap-3 py-1.5 hover:bg-hover">
                      <BrandLogo brand={labBrand(item.lab)} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-primary">{item.name}</span>
                        <span className="num block truncate text-[0.8125rem] text-muted">
                          {formatPrice(item.cost.input)} in, {formatPrice(item.cost.output)} out, {formatTokens(item.context)}
                        </span>
                      </span>
                      <span className="num text-[0.8125rem] text-muted">{formatMonth(item.releaseDate)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}
        </aside>
      </div>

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
    <div>
      <div className="overflow-x-auto">
        <table className="plain">
          <thead>
            <tr>
              <th>Token type</th>
              <th className="r">Standard</th>
              {model.over200k ? <th className="r">Over 200K context</th> : null}
              {model.modes.map((mode) => (
                <th key={mode.name} className="r capitalize">
                  {mode.name} mode
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(rows.length ? rows : COST_ROWS.slice(0, 2)).map((row) => (
              <tr key={row.key}>
                <td>{row.label}</td>
                <td className="r font-medium">{formatPrice(model.cost[row.key])}</td>
                {model.over200k ? <td className="r">{formatPrice(model.over200k[row.key])}</td> : null}
                {model.modes.map((mode) => (
                  <td key={mode.name} className="r">
                    {row.key === "input" ? formatPrice(mode.input) : row.key === "output" ? formatPrice(mode.output) : "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {model.tiers.length ? (
        <p className="mt-3 text-[0.8125rem] text-muted">
          {model.tiers.map((tier) => `Above ${formatTokens(tier.size)} context: ${formatPrice(tier.input)} in, ${formatPrice(tier.output)} out.`).join(" ")}
        </p>
      ) : null}
    </div>
  );
}
