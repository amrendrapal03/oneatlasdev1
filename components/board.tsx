"use client";

import Link from "@/components/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { Choose } from "@/components/choose";
import { CompareToggle } from "@/components/compare-tray";
import { CopyButton } from "@/components/copy-button";
import { FrontierChart } from "@/components/frontier-chart";
import { Flag, ModalityList } from "@/components/model-cells";
import { VOLUME_CHOICES } from "@/components/volume-control";
import { cn } from "@/lib/cn";
import { unpackRows, type Packed } from "@/lib/pack";
import { compareHref } from "@/lib/compare-href";
import { formatBill, formatDate, formatMonth, formatPrice, formatTokens, modelHref } from "@/lib/format";
import { CLOSE_ELO, CLOSE_SHARE, JOBS, jobOf, lineup, MIN_PROVIDERS, NEEDS, type BoardModel, type Job, type JobId, type Lineup, type NeedId, type Pick } from "@/lib/picks";
import { scoreText, TESTS } from "@/lib/verdict";
import { setVolume, useVolume, VOLUMES } from "@/lib/workload";

const REST = 7;
const MORE = 15;

const BUDGETS = [100, 500, 1_000, 5_000, 25_000];
const BUDGET_CHOICES = [{ value: "", label: "any" }, ...BUDGETS.map((amount) => ({ value: String(amount), label: `up to $${amount.toLocaleString("en-US")} a month` }))];
const JOB_CHOICES = JOBS.map((job) => ({ value: job.id, label: job.noun }));

type Lens = "overview" | "quality" | "cost" | "build" | "risk";
type LensColumn = { label: string; hint?: string; cell: (model: BoardModel, bill: (blended: number | null) => string) => ReactNode };

const LENSES: { id: Lens; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "quality", label: "Quality" },
  { id: "cost", label: "Cost" },
  { id: "build", label: "Build" },
  { id: "risk", label: "Risk" },
];

const SCORES = [
  { key: "intelligence", label: "Intel." },
  { key: "coding", label: "Coding" },
  { key: "terminal_bench", label: "Terminal" },
  { key: "arena", label: "Design", elo: true },
  { key: "strategy", label: "Strategy" },
  { key: "hle", label: "HLE" },
];

const month: LensColumn = { label: "A month", hint: "3 parts input to 1 part output, at list price", cell: (model, bill) => bill(model.blended) };

function lensColumns(lens: Lens, job: Job): LensColumn[] {
  if (lens === "quality") {
    return SCORES.filter((item) => item.key !== job.metric)
      .slice(0, 5)
      .map((item) => ({ label: item.label, cell: (model) => scoreText(model.scores[item.key], item.elo) }));
  }
  if (lens === "cost") {
    return [
      month,
      { label: "Input", hint: "USD per 1M tokens", cell: (model) => formatPrice(model.input) },
      { label: "Output", hint: "USD per 1M tokens", cell: (model) => formatPrice(model.output) },
      { label: "Cached", hint: "Repeated input, USD per 1M tokens", cell: (model) => formatPrice(model.cacheRead) },
      { label: "In batch", hint: "Monthly cost when jobs can wait", cell: (model, bill) => bill(model.batch) },
    ];
  }
  if (lens === "build") {
    return [
      { label: "Max out", hint: "Longest reply, tokens", cell: (model) => formatTokens(model.outputLimit) },
      { label: "Reads", cell: (model) => <ModalityList list={model.reads.filter((kind) => kind !== "text")} /> },
      { label: "Thinks", hint: "Reasoning", cell: (model) => <Flag value={model.reasoning} label="Reasoning" /> },
      { label: "Tools", hint: "Tool calling", cell: (model) => <Flag value={model.tools} label="Tool calling" /> },
      { label: "JSON", hint: "Structured output", cell: (model) => <Flag value={model.json} label="Structured output" /> },
    ];
  }
  if (lens === "risk") {
    return [
      { label: "Providers", cell: (model) => model.providers },
      { label: "Weights", cell: (model) => (model.open ? "Open" : "Closed") },
      { label: "Dearest", hint: "Dearest provider against the cheapest", cell: (model) => (model.low && model.high ? `${(model.high / model.low).toFixed(1)}×` : "—") },
      { label: "Knows to", hint: "Training data cutoff", cell: (model) => formatMonth(model.knowledge).replace(" 20", " ’") },
      { label: "Released", cell: (model) => formatDate(model.released).replace(/ \d+, 20/, " ’") },
    ];
  }
  return [
    month,
    { label: "Context", hint: "Tokens it can read at once", cell: (model) => formatTokens(model.context) },
    { label: "Providers", cell: (model) => model.providers },
    { label: "Weights", cell: (model) => (model.open ? "Open" : "Closed") },
    { label: "Tested", hint: `Published results, out of ${TESTS} tests`, cell: (model) => `${Object.keys(model.scores).length} of ${TESTS}` },
  ];
}

/** The answer in two sentences, for people who will repeat it in a meeting. */
function answer({ picks }: Lineup, elo?: boolean) {
  const lead = picks[0];
  const value = picks.find((pick) => pick.role === "workhorse");
  if (!lead) return "No rated model has all of that. Raise the budget or drop a requirement to see an answer.";
  if (!value) return `${lead.model.name} is the strongest, and nothing cheaper comes close.`;
  const kept = elo ? `sits within ${Math.round(lead.score - value.score)} Elo of it` : `keeps ${Math.round((value.score / lead.score) * 100)}% of that score`;
  const cost = Math.round((value.model.blended / lead.model.blended) * 100);
  return `${lead.model.name} is the strongest. ${value.model.name} ${kept} for ${cost < 1 ? "under 1" : cost}% of the cost.`;
}

/** The whole product on one screen: say what it is for, get ranked answers, the bill, and the evidence. */
export function Board({ packed }: { packed: Packed<BoardModel> }) {
  const models = useMemo(() => unpackRows(packed), [packed]);
  const volume = useVolume();
  const [jobId, setJobId] = useState<JobId>("everyday");
  const [needs, setNeeds] = useState<NeedId[]>([]);
  const [budget, setBudget] = useState<number | null>(null);
  const [lens, setLens] = useState<Lens>("overview");
  const [extra, setExtra] = useState(0);
  const [active, setActive] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  // The page is static, so a shared board is restored once it is in the browser.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    /* eslint-disable react-hooks/set-state-in-effect */
    if (params.has("for")) setJobId(jobOf(params.get("for") ?? "").id);
    if (params.has("needs")) setNeeds(NEEDS.map((need) => need.id).filter((id) => (params.get("needs") ?? "").split(",").includes(id)));
    const cap = Number(params.get("budget"));
    if (BUDGETS.includes(cap)) setBudget(cap);
    const asked = LENSES.find((item) => item.id === params.get("view"));
    if (asked) setLens(asked.id);
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    if (!ready) return;
    const params = new URLSearchParams();
    if (jobId !== "everyday") params.set("for", jobId);
    if (needs.length) params.set("needs", needs.join(","));
    if (budget) params.set("budget", String(budget));
    if (lens !== "overview") params.set("view", lens);
    const query = params.toString().replaceAll("%2C", ",");
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`);
  }, [budget, jobId, lens, needs, ready]);

  const job = jobOf(jobId);
  const cap = budget === null ? null : (budget * 1_000_000) / volume;
  const result = useMemo(() => lineup(models, job, NEEDS.filter((need) => needs.includes(need.id)).map((need) => need.test), cap), [cap, job, models, needs]);
  const { picks, eligible, rated } = result;
  const picked = new Set(picks.map((pick) => pick.model.id));
  const rest = eligible.filter((model) => !picked.has(model.id)).slice(0, REST + extra);
  const left = eligible.length - picks.length - rest.length;
  const rank = (model: BoardModel) => rated.filter((other) => (other.scores[job.metric] ?? 0) > (model.scores[job.metric] ?? 0)).length + 1;
  const bill = (blended: number | null) => formatBill(blended === null ? null : (blended * volume) / 1_000_000);
  const columns = lensColumns(lens, job);
  const narrowed = needs.length > 0 || budget !== null;
  const featured = useMemo(() => picks.map((pick) => pick.model.id), [picks]);
  const fit = useMemo(() => (narrowed ? new Set(eligible.map((model) => model.id)) : null), [eligible, narrowed]);
  const toggle = (id: NeedId) => (setNeeds(needs.includes(id) ? needs.filter((item) => item !== id) : [...needs, id]), setExtra(0));
  const clear = () => (setNeeds([]), setBudget(null), setExtra(0));
  const topOpen = eligible.find((model) => model.open);
  const tag = (pick: Pick) => (pick.role === "lead" ? "Strongest" : pick.role === "workhorse" ? "Best value" : pick.model.id === topOpen?.id ? "Best open" : "Backup");
  const said = answer(result, job.elo);
  const amount = VOLUMES.find((item) => item.tokens === volume)?.label ?? "";

  const note = () =>
    [
      `AI model choice for ${job.noun}, at ${amount} tokens a month`,
      said,
      "",
      "| Pick | Model | Score | Cost a month | Context | Providers |",
      "| --- | --- | --- | --- | --- | --- |",
      ...picks.map((pick) => `| ${tag(pick)} | ${pick.model.name} (${pick.model.lab.name}) | ${scoreText(pick.score, job.elo)} | ${bill(pick.model.blended)} | ${formatTokens(pick.model.context)} | ${pick.model.providers} |`),
      "",
      `Score: ${job.test}. Costs are list prices at 3 parts input to 1 part output.`,
      `${window.location.origin}/?for=${job.id}${needs.length ? `&needs=${needs.join(",")}` : ""}${budget ? `&budget=${budget}` : ""}`,
    ].join("\n");

  const line = (model: BoardModel, pick?: Pick<BoardModel>) => (
    <li key={model.id} className={cn("board-row", pick && "board-pick", active === model.id && "board-on")} onMouseEnter={() => setActive(model.id)} onMouseLeave={() => setActive(null)}>
      <span className="text-muted max-sm:hidden">{rank(model)}</span>
      <span className="flex min-w-0 items-center gap-2.5">
        <BrandLogo brand={model.lab} size="sm" />
        <span className="min-w-0">
          <span className={cn("flex min-w-0 items-baseline gap-2", pick && "max-sm:flex-col-reverse max-sm:gap-0")}>
            <Link href={modelHref(model.id)} className={cn("hover:text-primary", pick ? "text-[1.0625rem] leading-tight font-semibold sm:truncate" : "truncate font-medium")}>
              {model.name}
            </Link>
            {pick ? <span className="shrink-0 text-[0.8125rem] font-semibold text-accent">{tag(pick)}</span> : <span className="truncate text-[0.8125rem] text-muted max-sm:hidden">{model.lab.name}</span>}
          </span>
          {pick ? <span className="block text-[0.8125rem] leading-snug text-ink-2 sm:truncate">{pick.reason}</span> : null}
        </span>
      </span>
      <span className="text-right font-semibold">{scoreText(model.scores[job.metric], job.elo)}</span>
      {columns.map((column, index) => (
        <span key={column.label} className={cn("flex justify-end text-right", index > 0 && "text-ink-2 max-md:hidden", index > 2 && "max-lg:hidden")}>
          {column.cell(model, bill)}
        </span>
      ))}
      <span className="flex justify-end max-sm:hidden">
        <CompareToggle pick={{ id: model.id, name: model.name, lab: model.lab }} />
      </span>
    </li>
  );

  return (
    <>
      <section className="band hero" aria-label="Choose a use case">
        <div className="wrap">
          <h1 className="ask">
            The best AI model for{" "}
            <Choose look="ask" label="Use case" value={jobId} options={JOB_CHOICES} onChange={(next) => (setJobId(next as JobId), setExtra(0))} /> at{" "}
            <Choose look="ask" label="Tokens a month" value={String(volume)} options={VOLUME_CHOICES} onChange={(next) => setVolume(Number(next))} />
          </h1>
          <p className="mt-2.5 max-w-[60rem] text-[1.0625rem] leading-snug text-[var(--band-soft)]" aria-live="polite">
            {narrowed && picks.length ? `${eligible.length} of ${rated.length} models fit. ${said}` : said}
          </p>
          <fieldset className="hero-needs">
            <legend className="sr-only">Must have</legend>
            <span className="inline-flex items-center gap-1.5">
              Budget
              <Choose look="band" label="Budget" value={budget === null ? "" : String(budget)} options={BUDGET_CHOICES} onChange={(next) => (setBudget(next ? Number(next) : null), setExtra(0))} />
            </span>
            {NEEDS.map((need) => {
              const on = needs.includes(need.id);
              // How many of the models on screen would be left, so a tick never comes as a surprise.
              const count = eligible.filter(need.test).length;
              return (
                <label key={need.id} className="band-check" data-off={!on && count === 0}>
                  <input type="checkbox" checked={on} disabled={!on && count === 0} onChange={() => toggle(need.id)} />
                  <span>{need.label}</span> <span className="text-[0.8125rem] text-[var(--band-soft)]">{count}</span>
                </label>
              );
            })}
            {narrowed ? (
              <button type="button" className="font-semibold text-[var(--band-pick)] underline underline-offset-4" onClick={clear}>
                Clear filters
              </button>
            ) : null}
          </fieldset>
        </div>
      </section>

      <section className="wrap -mt-12" aria-label="Answers">
        <div className="board">
          <div className="min-w-0">
            {picks.length === 0 ? (
              <div className="p-8">
                <p className="heading">No rated model has all of that</p>
                <p className="mt-1 text-ink-2">
                  {rated.length} models are rated for {job.noun}. Raise the budget or drop a requirement to see them.
                </p>
                <button type="button" className="btn btn-primary mt-4" onClick={clear}>
                  Clear requirements
                </button>
              </div>
            ) : (
              <>
                <div className="lens strip px-4 sm:px-5" role="group" aria-label="What to compare">
                  {LENSES.map((item) => (
                    <button key={item.id} type="button" className="lens-tab" aria-pressed={lens === item.id} onClick={() => setLens(item.id)}>
                      {item.label}
                    </button>
                  ))}
                </div>
                <div className="board-row board-head">
                  <span className="max-sm:hidden">Rank</span>
                  <span>Model</span>
                  <span className="text-right">{job.elo ? "Elo" : "Score"}</span>
                  {columns.map((column, index) => (
                    <span key={column.label} title={column.hint} className={cn("text-right", index > 0 && "max-md:hidden", index > 2 && "max-lg:hidden")}>
                      {column.label}
                    </span>
                  ))}
                  <span className="text-right max-sm:hidden">Compare</span>
                </div>
                <ol>
                  {picks.map((pick) => line(pick.model, pick))}
                  {rest.map((model) => line(model))}
                </ol>
                {left > 0 ? (
                  <button type="button" className="board-more" onClick={() => setExtra(extra + MORE)}>
                    Show {Math.min(MORE, left)} more of {left}
                  </button>
                ) : null}
              </>
            )}
          </div>
          <div className="board-side">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-semibold">{job.test} against cost</h2>
              <p className="text-[0.8125rem] text-muted">{narrowed ? `${eligible.length} of ${rated.length} fit` : `${rated.length} rated`}</p>
            </div>
            <FrontierChart models={models} fit={fit} job={job} volume={volume} featured={featured} active={active} onActive={setActive} className="mt-2 h-72 lg:h-auto lg:max-h-[31rem] lg:min-h-[24rem] lg:flex-1" />
            <p className="mt-3 text-[0.8125rem] text-muted">The line is the best score at each price. Below it, something better costs the same or less.</p>
          </div>
          <div className="board-foot">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              {picks.length > 1 ? (
                <Link href={compareHref(picks.map((pick) => pick.model.id))} className="btn btn-primary">
                  Compare the {picks.length === 3 ? "three" : "two"}
                </Link>
              ) : null}
              <Link href={job.board} className="link">
                All {rated.length} rated for {job.noun}
              </Link>
              {picks.length ? <CopyButton label="Copy for your team" value={note} /> : null}
            </div>
            <details className="text-[0.875rem] text-muted">
              <summary className="hover:text-ink">How we choose</summary>
              <p className="mt-2 max-w-[60rem]">
                Strongest has the highest {job.test}. Best value is the cheapest model {job.elo ? `within ${CLOSE_ELO} Elo of it` : `that keeps at least ${CLOSE_SHARE * 100}% of it`}. The third is the best open-weights model from another lab, or the strongest rival when the first is open. The last two need {MIN_PROVIDERS} or more providers. “Tested” counts published results across {TESTS} tests, so a low number means thinner evidence. Costs are list prices at 3 parts input to 1 part output. The same task can take more tokens on one model than another, so test with your own work before you commit.
              </p>
            </details>
          </div>
        </div>
      </section>
    </>
  );
}
