"use client";

import Link from "@/components/link";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { CopyButton } from "@/components/copy-button";
import { Icon } from "@/components/icons";
import { Flag, ModalityList } from "@/components/model-cells";
import { VolumeControl } from "@/components/volume-control";
import { DOMAIN_BENCHMARKS } from "@/lib/benchmarks";
import { cn } from "@/lib/cn";
import { compareHref, MAX_PICKS, setPicks } from "@/lib/compare-store";
import { blendedPrice, formatBill, formatDate, formatInteger, formatMonth, formatPrice, formatScore, formatTokens, modelHref, typeLabel } from "@/lib/format";
import type { CompareFacts } from "@/lib/compare-facts";
import { SHAPES, shapeCost, type Shape } from "@/lib/shapes";
import type { ModelRecord, RecordFile } from "@/lib/record";
import { load, warm } from "@/lib/remote";
import { shardUrl } from "@/lib/shard";
import { loadSearch } from "@/lib/unbuilt";
import type { Brand } from "@/lib/types";
import { TESTS } from "@/lib/verdict";
import { useVolume } from "@/lib/workload";

export type CompareModel = {
  id: string;
  name: string;
  lab: string;
  family: string | null;
  type: string;
  status: string;
  open_weights: boolean | null;
  reasoning: boolean | null;
  tool_call: boolean | null;
  structured_output: boolean | null;
  temperature: boolean | null;
  attachment: boolean | null;
  modalities: { input: string[]; output: string[] };
  limit: { context: number | null; input: number | null; output: number | null };
  cost: { input: number | null; output: number | null; cacheRead?: number | null; cacheWrite?: number | null };
  benchmarks: Record<string, number | null | undefined>;
  providers: string[];
  offering_count: number;
  knowledge: string | null;
  release_date: string | null;
  last_updated: string | null;
  facts?: CompareFacts;
};

type Row = {
  label: string;
  note?: string;
  /** Text used to tell whether the models differ. */
  text: (model: CompareModel) => string;
  render?: (model: CompareModel) => ReactNode;
  /** Numeric rows get a bar and a best value. */
  number?: (model: CompareModel) => number | null;
  better?: "high" | "low";
};
type Group = { title: string; rows: Row[] };

const yesNo = (value: boolean | null) => (value === null ? "Unknown" : value ? "Yes" : "No");
const support = (label: string, pick: (model: CompareModel) => boolean | null): Row => ({ label, text: (model) => yesNo(pick(model)), render: (model) => <Flag value={pick(model)} label={label} /> });
const bench = (label: string, key: string, elo = false): Row => ({
  label,
  text: (model) => (model.benchmarks[key] == null ? "—" : elo ? Math.round(model.benchmarks[key]).toLocaleString("en-US") : formatScore(model.benchmarks[key])),
  number: (model) => model.benchmarks[key] ?? null,
  better: "high",
});

const list = (items: string[] | undefined) => (items?.length ? items.join(", ") : "—");
const valueOf = (model: CompareModel) => {
  const blended = blendedPrice(model.cost.input, model.cost.output);
  return model.benchmarks.intelligence != null && blended ? model.benchmarks.intelligence / blended : null;
};
const shaped = (model: CompareModel, shape: Shape) =>
  model.cost.input === null || model.cost.output === null ? null : shapeCost({ input: model.cost.input, output: model.cost.output, cacheRead: model.cost.cacheRead ?? null, batch: model.facts?.batch?.blended ?? null }, shape);

const GROUPS: Group[] = [
  {
    title: "How good it is",
    rows: [bench("Intelligence Index", "intelligence"), bench("Coding Agent Index", "coding"), bench("Design Arena Elo", "arena_elo", true), ...DOMAIN_BENCHMARKS.map((item) => bench(item.label, item.key)), { label: "Tested on", text: (model) => (model.facts?.tests ? `${model.facts.tests} of ${TESTS} tests` : "—"), number: (model) => model.facts?.tests ?? null, better: "high" }],
  },
  {
    title: "Prices",
    rows: [
      { label: "Input per 1M", text: (model) => formatPrice(model.cost.input), number: (model) => model.cost.input, better: "low" },
      { label: "Output per 1M", text: (model) => formatPrice(model.cost.output), number: (model) => model.cost.output, better: "low" },
      { label: "Cache read", text: (model) => formatPrice(model.cost.cacheRead ?? null), number: (model) => model.cost.cacheRead ?? null, better: "low" },
      { label: "Cache write", text: (model) => formatPrice(model.cost.cacheWrite ?? null), number: (model) => model.cost.cacheWrite ?? null, better: "low" },
      { label: "Batch input per 1M", text: (model) => formatPrice(model.facts?.batch?.input ?? null), number: (model) => model.facts?.batch?.input ?? null, better: "low" },
      { label: "Batch output per 1M", text: (model) => formatPrice(model.facts?.batch?.output ?? null), number: (model) => model.facts?.batch?.output ?? null, better: "low" },
      { label: "Past 200K tokens", text: (model) => (model.facts?.long ? `${formatPrice(model.facts.long[0])} in, ${formatPrice(model.facts.long[1])} out` : "—") },
      { label: "One web search", text: (model) => (model.facts?.webSearch ? `$${model.facts.webSearch}` : "—"), number: (model) => model.facts?.webSearch ?? null, better: "low" },
      { label: "Speed tiers", text: (model) => list(model.facts?.modes) },
      { label: "Intelligence per $", text: (model) => { const value = valueOf(model); return value === null ? "—" : value >= 10 ? String(Math.round(value)) : value.toFixed(1); }, number: valueOf, better: "high" },
    ],
  },
  {
    title: "How much it handles",
    rows: [
      { label: "Context window", text: (model) => formatTokens(model.limit.context), number: (model) => model.limit.context, better: "high" },
      { label: "Max input", text: (model) => formatTokens(model.limit.input), number: (model) => model.limit.input, better: "high" },
      { label: "Max output", text: (model) => formatTokens(model.limit.output), number: (model) => model.limit.output, better: "high" },
    ],
  },
  {
    title: "What it can do",
    rows: [
      { label: "Reads", text: (model) => [...model.modalities.input].sort().join(), render: (model) => <ModalityList list={model.modalities.input} /> },
      { label: "Returns", text: (model) => [...model.modalities.output].sort().join(), render: (model) => <ModalityList list={model.modalities.output} /> },
      support("Reasoning", (model) => model.reasoning),
      { label: "Effort levels", text: (model) => list(model.facts?.effort?.map((item) => item.replace(/^Effort: /, ""))) },
      support("Thinks between tool calls", (model) => model.facts?.interleaved ?? null),
      support("Tool calling", (model) => model.tool_call),
      support("Structured output", (model) => model.structured_output),
      support("Temperature control", (model) => model.temperature),
      support("File attachments", (model) => model.attachment),
      { label: "API parameters", text: (model) => list(model.facts?.parameters), render: (model) => <Parameters names={model.facts?.parameters} /> },
    ],
  },
  {
    title: "How safe a bet it is",
    rows: [
      { label: "Providers", text: (model) => formatInteger(model.providers.length), number: (model) => model.providers.length, better: "high" },
      { label: "API listings", text: (model) => formatInteger(model.offering_count), number: (model) => model.offering_count, better: "high" },
      { label: "Cheapest provider", note: "Blended per 1M", text: (model) => (model.facts?.low ? `${model.facts.low.name}, ${formatPrice(model.facts.low.blended)}` : "—") },
      { label: "Dearest provider", text: (model) => (model.facts?.high ? `${model.facts.high.name}, ${formatPrice(model.facts.high.blended)}` : "—") },
      support("Open weights", (model) => model.open_weights),
      { label: "License", text: (model) => model.facts?.license ?? "—" },
      { label: "Download", text: (model) => model.facts?.huggingFace ?? "—", render: (model) => (model.facts?.huggingFace ? <a href={`https://huggingface.co/${model.facts.huggingFace}`} target="_blank" rel="noopener noreferrer" className="link">Hugging Face</a> : "—") },
      { label: "Status", text: (model) => model.status.charAt(0).toUpperCase() + model.status.slice(1) },
      { label: "Retires", text: (model) => formatDate(model.facts?.retires ?? null) },
      support("Moderated", (model) => model.facts?.moderated ?? null),
    ],
  },
  {
    title: "About",
    rows: [
      { label: "Released", text: (model) => formatDate(model.release_date) },
      { label: "Updated", text: (model) => formatDate(model.last_updated) },
      { label: "Knowledge", text: (model) => formatMonth(model.knowledge) },
      { label: "Type", text: (model) => typeLabel(model.type) },
      { label: "Family", text: (model) => model.family ?? "—" },
      { label: "Tokenizer", text: (model) => model.facts?.tokenizer ?? "—" },
    ],
  },
];

function Parameters({ names }: { names?: string[] }) {
  if (!names?.length) return "—";
  return (
    <details>
      <summary className="link">{names.length} supported</summary>
      <span className="code mt-1 block text-[0.8125rem] leading-relaxed text-ink-2">{names.join(", ")}</span>
    </details>
  );
}

const WINS: { label: string; pick: (model: CompareModel) => number | null; show: (value: number | null) => string; better: "high" | "low" }[] = [
  { label: "Smartest", pick: (model) => model.benchmarks.intelligence ?? null, show: formatScore, better: "high" },
  { label: "Lowest price", pick: (model) => blendedPrice(model.cost.input, model.cost.output), show: formatPrice, better: "low" },
  { label: "Longest context", pick: (model) => model.limit.context, show: formatTokens, better: "high" },
  { label: "Most providers", pick: (model) => model.providers.length, show: formatInteger, better: "high" },
];

/**
 * The best value as shown, or null when fewer than two models have one or they all tie.
 * Values that read the same on screen (1,050,000 and 1,048,576 are both 1.05M) count as a tie.
 */
function bestOf(items: { value: number | null; shown: string }[], better: "high" | "low") {
  const known = items.filter((item): item is { value: number; shown: string } => item.value !== null);
  if (known.length < 2 || known.every((item) => item.shown === known[0].shown)) return null;
  return known.reduce((best, item) => ((better === "high" ? item.value > best.value : item.value < best.value) ? item : best)).shown;
}

/** A model as the picker lists it. */
export type Choice = { id: string; name: string; lab: string; providers: number; score: number | null };

const fromRecord = (record: ModelRecord): CompareModel => ({ ...record.model, facts: record.facts });

/** `initial` holds the models drawn at first, and `top` the ones the picker suggests. */
export function CompareView({ labs: sentLabs, initial, top, categories }: { labs: Record<string, Brand>; initial: CompareModel[]; top: Choice[]; /** Design Arena categories, most entered first. */ categories: { key: string; label: string }[] }) {
  const [models, setModels] = useState<CompareModel[]>(initial);
  const [labs, setLabs] = useState(sentLabs);
  const [choices, setChoices] = useState<Choice[]>(top);
  const [loaded, setLoaded] = useState(false);
  /** Set while a shared or saved selection is on its way. */
  const [waiting, setWaiting] = useState(false);
  const [failed, setFailed] = useState(false);
  const [ids, setIds] = useState<string[]>(() => initial.map((model) => model.id));
  const [onlyDiffs, setOnlyDiffs] = useState(false);
  const volume = useVolume();
  const brand = (id: string): Brand => labs[id] ?? { id, name: id, logo: false };

  /** Loads the records for these models, and says which of them exist. */
  const bring = useCallback(async (wanted: string[]) => {
    const files = await Promise.all(wanted.map((id) => load<RecordFile>(shardUrl(id))));
    const found = wanted.flatMap((id, index) => (files[index][id] ? [files[index][id]] : []));
    setModels((current) => [...current, ...found.map(fromRecord).filter((model) => !current.some((item) => item.id === model.id))]);
    setLabs((current) => ({ ...current, ...Object.fromEntries(found.map(({ model, lab }) => [model.lab, { id: model.lab, ...lab }])) }));
    return found.map((record) => record.model.id);
  }, []);

  useEffect(() => {
    const wanted = (new URLSearchParams(window.location.search).get("m") ?? "").split(",").map((id) => id.trim()).filter(Boolean).slice(0, MAX_PICKS);
    let saved: string[] = [];
    try {
      saved = (JSON.parse(localStorage.getItem("oneatlas:compare") ?? "[]") as { id: string }[]).map((item) => item.id);
    } catch {
      // No saved selection to restore.
    }
    let live = true;
    const start = async () => {
      const lists = [wanted, saved].filter((list) => list.length > 0);
      if (lists.length && !lists[0].every((id) => initial.some((model) => model.id === id))) setWaiting(true);
      for (const list of lists) {
        const found = await bring(list);
        if (!live) return;
        if (found.length === 0) continue;
        setIds(found);
        break;
      }
      setLoaded(true);
      setWaiting(false);
    };
    start().catch(() => {
      if (live) setFailed(true);
    });
    loadSearch().then(
      (index) => {
        if (!live) return;
        setChoices(index.models.map(([id, name, lab, providers, score]) => ({ id, name, lab, providers, score })));
        setLabs((current) => ({ ...Object.fromEntries(index.labs.map(([id, name, logo]) => [id, { id, name, logo }])), ...current }));
      },
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [bring, initial]);

  const byId = useMemo(() => new Map(models.map((model) => [model.id, model])), [models]);
  const selected = useMemo(() => ids.map((id) => byId.get(id)).filter((model): model is CompareModel => Boolean(model)), [byId, ids]);

  useEffect(() => {
    if (!loaded) return;
    const url = new URL(window.location.href);
    if (ids.length) url.searchParams.set("m", ids.join(","));
    else url.searchParams.delete("m");
    window.history.replaceState(window.history.state, "", url.toString());
  }, [ids, loaded]);

  function change(next: string[]) {
    setIds(next);
    const known = new Map<string, Pick<Choice, "id" | "name" | "lab">>([...choices.map((item) => [item.id, item] as const), ...models.map((item) => [item.id, item] as const)]);
    setPicks(next.flatMap((id) => known.get(id) ?? []).map((model) => ({ id: model.id, name: model.name, lab: brand(model.lab) })));
  }

  const add = (id: string) => void bring([id]).then((found) => (found.length ? change([...ids, id]) : undefined), () => undefined);

  if (failed && (waiting || models.length === 0)) {
    return (
      <div className="border-t border-line py-10">
        <p className="text-[0.9375rem]">The model list didn’t load. Check your connection, then try again.</p>
        <button type="button" className="btn btn-primary mt-4" onClick={() => window.location.reload()}>
          Try again
        </button>
      </div>
    );
  }
  if (waiting || models.length === 0) {
    return (
      <div role="status" aria-label="Loading models" className="grid gap-4 md:grid-cols-4">
        {[0, 1, 2, 3].map((slot) => (
          <div key={slot} className="h-24 bg-container" />
        ))}
      </div>
    );
  }

  const slots = Math.min(MAX_PICKS, selected.length + 1);
  const wins = WINS.map((win) => ({ ...win, best: bestOf(selected.map((model) => ({ value: win.pick(model), shown: win.show(win.pick(model)) })), win.better) }));
  const differs = (row: Row) => new Set(selected.map(row.text)).size > 1;
  const known = (row: Row) => selected.some((model) => row.text(model) !== "—");
  const bills: Row[] = SHAPES.map((shape) => ({
    label: shape.id === "chat" ? "Chat and support" : shape.label,
    note: shape.note,
    text: (model) => {
      const cost = shaped(model, shape);
      return formatBill(cost === null ? null : (cost * volume) / 1_000_000);
    },
    number: (model) => shaped(model, shape),
    better: "low",
  }));
  const [quality, cost, ...others] = GROUPS;
  const design: Group = { title: "Design Arena, by category", rows: categories.map((item) => ({ label: item.label, text: (model: CompareModel) => formatInteger(model.facts?.arena?.[item.key] ?? null), number: (model: CompareModel) => model.facts?.arena?.[item.key] ?? null, better: "high" as const })).filter((row) => selected.filter((model) => row.number(model) !== null).length >= Math.min(2, selected.length)) };
  const groups = [quality, { title: "Your bill each month", rows: bills }, cost, ...others, design];
  const template = { "--cols": `repeat(${slots}, minmax(0, 1fr))` } as React.CSSProperties;
  const controls = (
    <>
      <button type="button" className="chip" aria-pressed={onlyDiffs} onClick={() => setOnlyDiffs((value) => !value)} disabled={selected.length < 2}>
        {onlyDiffs ? <Icon name="check" size={14} /> : null}
        Differences only
      </button>
      {selected.length > 1 ? (
        <span className="flex flex-wrap gap-x-1">
          <CopyLink ids={ids} />
          <CopyButton label="Copy table" value={() => toMarkdown(selected, groups)} />
        </span>
      ) : null}
    </>
  );
  const line = "grid grid-cols-[var(--cols)] gap-x-3 md:grid-cols-[11rem_var(--cols)] md:gap-x-5";

  return (
    <div style={template}>
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 pb-3">
        <p className="max-w-[60rem] text-[1.0625rem] font-medium" aria-live="polite">
          {summarize(selected)}
        </p>
        <VolumeControl />
      </div>
      <div className="flex items-center gap-2 pb-2 md:hidden">{controls}</div>
      <div className={cn(line, "sticky top-13 z-30 border-b border-line bg-surface px-4 py-2.5")}>
        <div className="flex flex-col items-start justify-end gap-2 max-md:hidden">{controls}</div>
        {selected.map((model) => (
          <div key={model.id} className="relative flex min-w-0 flex-col">
            <div className="flex items-start justify-between gap-1">
              <BrandLogo brand={brand(model.lab)} size="md" />
              <button type="button" className="icon-btn -mt-1 -mr-1 size-8!" onClick={() => change(ids.filter((id) => id !== model.id))} aria-label={`Remove ${model.name}`}>
                <Icon name="close" size={14} />
              </button>
            </div>
            <Link href={modelHref(model.id)} title={model.id} className="mt-2 line-clamp-2 font-semibold hover:text-link md:text-[1.125rem] md:leading-tight">
              {model.name}
            </Link>
            <p className="truncate text-[0.8125rem] text-muted">{brand(model.lab).name}</p>
            <p className="text-[0.8125rem] font-semibold text-accent max-md:hidden">
              {wins
                .filter((win) => win.best !== null && win.show(win.pick(model)) === win.best)
                .map((win, index) => (index ? win.label.toLowerCase() : win.label))
                .join(", ")}
            </p>
          </div>
        ))}
        {selected.length < MAX_PICKS ? <AddModel models={choices} taken={ids} brand={brand} onAdd={add} /> : null}
      </div>

      {selected.length === 0 ? (
        <p className="py-10 text-[0.9375rem] text-ink-2">Add two or more models to see them side by side.</p>
      ) : (
        groups.map((group) => {
          const rows = group.rows.filter((row) => known(row) && (!onlyDiffs || selected.length < 2 || differs(row)));
          if (rows.length === 0) return null;
          return (
            <section key={group.title} aria-label={group.title}>
              <h2 className="bg-container px-4 py-1.5 font-semibold">{group.title}</h2>
              <dl>
                {rows.map((row) => {
                  const values = selected.map((model) => row.number?.(model) ?? null);
                  const best = row.number && row.better ? bestOf(selected.map((model, index) => ({ value: values[index], shown: row.text(model) })), row.better) : null;
                  return (
                    <div key={row.label} className={cn(line, "border-t border-hairline bg-surface px-4 py-1.5 hover:bg-hover")}>
                      <dt className="text-muted max-md:col-span-full max-md:pb-1 max-md:text-[0.8125rem] md:self-center">
                        {row.label}
                        {row.note ? <span className="block text-[0.8125rem] leading-tight max-md:inline max-md:before:content-[',_']">{row.note}</span> : null}
                      </dt>
                      {selected.map((model) => {
                        const top = best !== null && row.text(model) === best;
                        return (
                          <dd key={model.id} className="num flex min-w-0 flex-col justify-center">
                            <span className={cn("min-w-0 break-words", top ? "font-semibold text-accent" : undefined, row.text(model) === "—" && "text-faint")}>
                              {row.render ? row.render(model) : row.text(model)}
                              {top ? <span className="sr-only"> (best)</span> : null}
                            </span>
                          </dd>
                        );
                      })}
                    </div>
                  );
                })}
              </dl>
            </section>
          );
        })
      )}
    </div>
  );
}

/** The trade-off in a sentence or two, for people who will not read the table. */
function summarize(models: CompareModel[]) {
  const rated = models.filter((model) => model.benchmarks.intelligence != null && blendedPrice(model.cost.input, model.cost.output));
  if (rated.length < 2) return "Add models to see how they trade off.";
  const score = (model: CompareModel) => model.benchmarks.intelligence ?? 0;
  const price = (model: CompareModel) => blendedPrice(model.cost.input, model.cost.output) ?? 0;
  const best = [...rated].sort((a, b) => score(b) - score(a) || price(a) - price(b))[0];
  const cheapest = [...rated].sort((a, b) => price(a) - price(b) || score(b) - score(a))[0];
  if (best.id === cheapest.id) return `${best.name} scores highest and costs least of these.`;
  return `${best.name} scores highest. ${cheapest.name} keeps ${Math.round((score(cheapest) / score(best)) * 100)}% of that score for ${Math.max(1, Math.round((price(cheapest) / price(best)) * 100))}% of the price.`;
}

/** The comparison as a Markdown table, ready for a decision doc or an AI assistant. */
function toMarkdown(models: CompareModel[], groups: Group[]) {
  const line = (cells: string[]) => `| ${cells.join(" | ")} |`;
  const rows = groups.flatMap((group) => group.rows).filter((row) => models.some((model) => row.text(model) !== "—"));
  return [line(["", ...models.map((model) => model.name)]), line(["---", ...models.map(() => "---")]), ...rows.map((row) => line([row.label, ...models.map((model) => row.text(model).replaceAll(",", row.render ? ", " : ","))])), "", `Source: ${window.location.href}`].join("\n");
}

function CopyLink({ ids }: { ids: string[] }) {
  return <CopyButton value={() => `${window.location.origin}${compareHref(ids)}`} label="Copy link" />;
}

function AddModel({ models, taken, brand, onAdd }: { models: Choice[]; taken: string[]; brand: (id: string) => Brand; onAdd: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    input.current?.focus({ preventScroll: true });
    const onDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const free = models.filter((model) => !taken.includes(model.id));
    if (!needle) return free.filter((model) => model.score !== null).sort((a, b) => (b.score ?? 0) - (a.score ?? 0)).slice(0, 8);
    const rank = (model: Choice) => {
      const name = model.name.toLowerCase();
      return name === needle ? 3 : name.startsWith(needle) ? 2 : name.includes(needle) ? 1 : 0;
    };
    return free
      .filter((model) => `${model.name} ${model.id} ${brand(model.lab).name}`.toLowerCase().includes(needle))
      .sort((a, b) => rank(b) - rank(a) || b.providers - a.providers)
      .slice(0, 12);
  }, [brand, models, query, taken]);

  return (
    <div ref={root} className="relative min-w-0" onKeyDown={(event) => event.key === "Escape" && setOpen(false)}>
      <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)} className="flex h-full min-h-16 w-full items-center justify-center gap-1.5 rounded-[3px] border border-line text-primary hover:bg-hover">
        <Icon name="plus" size={16} />
        Add model
      </button>
      {open ? (
        <>
          <div className="fixed inset-0 z-[60] bg-[#100d33]/50 md:hidden" onClick={() => setOpen(false)} />
          <div role="dialog" aria-label="Add a model" className="pop z-[61] flex flex-col overflow-hidden max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:h-[75dvh] max-md:rounded-b-none md:absolute md:top-0 md:right-0 md:max-h-[26rem] md:w-80">
            <div className="p-3">
              <label className="field">
                <Icon name="search" size={15} className="text-muted" />
                <span className="sr-only">Search models</span>
                <input ref={input} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search models" autoComplete="off" spellCheck={false} />
              </label>
            </div>
            <ul className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
              {matches.length === 0 ? <li className="px-3 py-8 text-center text-muted">No model matches.</li> : null}
              {matches.map((model) => (
                <li key={model.id}>
                  <button
                    type="button"
                    onPointerEnter={() => warm(shardUrl(model.id))}
                    onClick={() => {
                      onAdd(model.id);
                      setQuery("");
                      setOpen(false);
                    }}
                    className="flex w-full items-center gap-3 rounded px-3 py-1.5 text-left hover:bg-container"
                  >
                    <BrandLogo brand={brand(model.lab)} size="md" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{model.name}</span>
                      <span className="block truncate text-[0.8125rem] text-muted">{brand(model.lab).name}</span>
                    </span>
                    {model.score === null ? null : <span className="text-muted">{formatScore(model.score)}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </>
      ) : null}
    </div>
  );
}
