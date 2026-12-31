import dynamic from "next/dynamic";
import Link from "next/link";
import type { ReactNode } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { CodeBlock } from "@/components/code-block";
import { Bill, ProviderLink } from "@/components/model-cells";

const CostShapes = dynamic(() => import("@/components/cost-shapes").then((mod) => mod.CostShapes));
import { DOMAIN_BENCHMARKS, INDEX_BENCHMARKS } from "@/lib/benchmarks";
import { compareHref } from "@/lib/compare-href";
import { listLabs, listModels, listProviders, snapshotDay } from "@/lib/data";
import { factsFor } from "@/lib/facts";
import { formatDate, formatPrice, labHref, modelHref } from "@/lib/format";
import { batchSavings, hostSavings, labRanks, needRows, openGaps, shortlist, type Saving } from "@/lib/home";
import { capabilityShares, releasesByMonth } from "@/lib/insights";
import { boardModels } from "@/lib/pick-data";
import { JOBS, lineup, type PickModel } from "@/lib/picks";
import { scoreText, TESTS } from "@/lib/verdict";

/* The lower half of the home page. Each part answers one question a buyer asks after the first pick. */

const n = (value: number) => value.toLocaleString("en-US");
const share = (value: number) => `${Math.round(value * 100)}%`;
const smart = (model: PickModel) => model.scores.intelligence ?? 0;

function Part({ id, title, lede, action, children }: { id: string; title: string; lede: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="wrap part">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-1">
        <div>
          <h2 id={`${id}-title`} className="part-title">
            {title}
          </h2>
          <p className="part-lede">{lede}</p>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function Named({ model, logo = false }: { model?: PickModel; logo?: boolean }) {
  if (!model) return <span className="text-muted">None</span>;
  return (
    <span className="flex items-center gap-2.5 whitespace-nowrap">
      {logo ? <BrandLogo brand={model.lab} size="sm" /> : null}
      <Link href={modelHref(model.id)} prefetch={false} className="font-medium hover:text-primary">
        {model.name}
      </Link>
    </span>
  );
}

const Cost = ({ model }: { model: PickModel }) => <Bill input={model.input} output={model.output} />;

/** Three people read this site, and each opens it with different questions. */
export function Roles() {
  const top = shortlist(3, 1);
  const roles: { title: string; links: [string, string][] }[] = [
    {
      title: "If you approve the spend",
      links: [
        ["What will it cost at our volume?", "#costs"],
        ["Can we pay less for the same model?", "#savings"],
        ["Are we locked in to one supplier?", "/models/?view=risk"],
        ["Is an open model good enough yet?", "#open"],
      ],
    },
    {
      title: "If you choose for the team",
      links: [
        ["Which model wins for our kind of work?", "#use-cases"],
        ["How do the top three compare?", compareHref(top.map((model) => model.id))],
        ["How solid is the evidence?", "#scores"],
        ["What changed this month?", "/models/?age=30&sort=released.desc"],
      ],
    },
    {
      title: "If you write the code",
      links: [
        ["Which ones meet my requirements?", "#requirements"],
        ["What are the limits and features?", "/models/?view=build"],
        ["Where can I get an API key?", "/providers/"],
        ["Can I pull this data myself?", "/docs/"],
      ],
    },
  ];
  return (
    <section aria-label="Start from your question" className="wrap mt-12 grid gap-x-12 gap-y-8 md:grid-cols-3">
      {roles.map((role) => (
        <div key={role.title}>
          <h2 className="heading border-b-[3px] border-[var(--primary)] pb-2">{role.title}</h2>
          <ul>
            {role.links.map(([label, href]) => (
              <li key={label} className="border-b border-hairline">
                {href.startsWith("#") ? (
                  <a href={href} className="block py-2 text-[1rem] text-primary hover:underline">
                    {label}
                  </a>
                ) : (
                  <Link href={href} className="block py-2 text-[1rem] text-primary hover:underline">
                    {label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

export function UseCases() {
  const models = boardModels();
  return (
    <Part id="use-cases" title="Every use case, decided" lede="The strongest model for each kind of work, and what you give up by paying less or going open.">
      <div className="sheet">
        <table className="plain min-w-[70rem]">
          <thead>
            <tr>
              <th>For</th>
              <th>Strongest</th>
              <th className="r">Score</th>
              <th className="r">A month</th>
              <th>Best value</th>
              <th className="r">Of top score</th>
              <th className="r">A month</th>
              <th>Best open</th>
              <th className="r">Of top score</th>
              <th className="r">Rated</th>
            </tr>
          </thead>
          <tbody>
            {JOBS.map((job) => {
              const result = lineup(models, job, [], null);
              const lead = result.picks[0]?.model;
              const value = result.picks.find((pick) => pick.role === "workhorse")?.model;
              const open = result.eligible.find((model) => model.open);
              const score = (model?: PickModel) => model?.scores[job.metric];
              // Elo has no zero, so a share of it means nothing. Show the gap instead.
              const against = (model?: PickModel) => {
                const own = score(model);
                const best = score(lead);
                if (own === undefined || best === undefined) return "—";
                return own === best ? "Top" : job.elo ? `${Math.round(best - own)} Elo behind` : share(own / best);
              };
              return (
                <tr key={job.id} className="whitespace-nowrap">
                  <td>
                    <Link href={job.board} className="link font-semibold">
                      {job.label}
                    </Link>
                  </td>
                  <td>
                    <Named model={lead} logo />
                  </td>
                  <td className="r font-semibold">{scoreText(score(lead), job.elo)}</td>
                  <td className="r">{lead ? <Cost model={lead} /> : "—"}</td>
                  <td>
                    <Named model={value} logo />
                  </td>
                  <td className="r">{value ? against(value) : "—"}</td>
                  <td className="r text-accent">{value ? <Cost model={value} /> : "—"}</td>
                  <td>
                    <Named model={open} logo />
                  </td>
                  <td className="r">{against(open)}</td>
                  <td className="r text-muted">{result.rated.length}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Part>
  );
}

export function Costs() {
  return (
    <Part
      id="costs"
      title="What it costs for the way you work"
      lede="Two teams with the same number of tokens can get very different bills. Long prompts, repeated context, and long replies are priced differently, so find the column that looks like your product."
      action={
        <Link href="/models/?view=cost" className="link">
          Every price, all models
        </Link>
      }
    >
      <CostShapes models={shortlist(14)} />
    </Part>
  );
}

function SavingTable({ rows, heading, last }: { rows: Saving[]; heading: string; last: "cached" | "provider" }) {
  return (
    <div className="sheet">
      <table className="plain min-w-[34rem]">
        <thead>
          <tr>
            <th>Model</th>
            <th className="r">List price</th>
            <th className="r">{heading}</th>
            <th className="r">You save</th>
            {last === "cached" ? <th className="r">Cached input</th> : <th>Sold by</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ model, other, provider, cached }) => (
            <tr key={model.id} className="whitespace-nowrap">
              <td>
                <Named model={model} logo />
              </td>
              <td className="r text-ink-2">
                <Bill input={model.blended} output={model.blended} />
              </td>
              <td className="r">
                <Bill input={other} output={other} />
              </td>
              <td className="r font-semibold text-accent">{share(1 - other / model.blended)}</td>
              {last === "cached" ? (
                <td className="r">{cached === null ? "—" : `${share(cached)} off`}</td>
              ) : (
                <td>
                  <ProviderLink brand={provider} className="text-ink-2" />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Savings() {
  return (
    <Part id="savings" title="Pay less for the same model" lede="You often don’t need a weaker model to cut the bill. What works depends on whether the weights are open.">
      <div className="mt-5 grid gap-x-10 gap-y-8 xl:grid-cols-2">
        <div className="min-w-0">
          <h3 className="heading">Closed models: let jobs wait</h3>
          <p className="mt-1 text-ink-2">Batch jobs come back later instead of at once, and repeated prompts are billed at the cached rate.</p>
          <SavingTable rows={batchSavings(8)} heading="In batch" last="cached" />
        </div>
        <div className="min-w-0">
          <h3 className="heading">Open models: shop around</h3>
          <p className="mt-1 text-ink-2">The same weights are sold by many hosts. Check speed limits, uptime, and data terms before you move.</p>
          <SavingTable rows={hostSavings(8)} heading="Cheapest host" last="provider" />
        </div>
      </div>
    </Part>
  );
}

export function OpenOrClosed() {
  const gaps = openGaps();
  const near = gaps.filter((gap) => gap.open.score >= gap.closed.score * 0.9).length;
  const widest = [...gaps].sort((a, b) => b.closed.score - b.open.score - (a.closed.score - a.open.score))[0];
  const max = 100;
  return (
    <section id="open" aria-labelledby="open-title" className="band part py-12">
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
          <div>
            <h2 id="open-title" className="part-title">
              Is an open model good enough yet?
            </h2>
            <p className="part-lede text-[var(--band-soft)]!">
              On {near} of {gaps.length} tests the best open model scores within 10% of the best closed one, or beats it. The widest gap is on {widest.label}, at {Math.round(widest.closed.score - widest.open.score)} points.
            </p>
          </div>
          <p className="flex gap-5 text-[0.9375rem]">
            <span className="inline-flex items-center gap-2">
              <span className="size-3 rounded-full bg-white" /> Best closed
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="size-3 rounded-full bg-[var(--accent-fill)]" /> Best open
            </span>
          </p>
        </div>
        <div className="mt-6">
          <div className="gap-row border-t-0! py-1! text-[0.8125rem] text-[var(--band-soft)] max-[899px]:hidden" aria-hidden="true">
            <span>Test</span>
            <span className="mx-2 flex justify-between">
              {[0, 25, 50, 75, 100].map((tick) => (
                <span key={tick}>{tick}</span>
              ))}
            </span>
            <span>Best closed</span>
            <span>Best open</span>
            <span className="text-right">Open is</span>
          </div>
          {gaps.map((gap) => {
            const difference = Math.round((gap.open.score - gap.closed.score) * 10) / 10;
            const left = (value: number) => `${(value / max) * 100}%`;
            return (
              <div key={gap.key} className="gap-row">
                <Link href={gap.key === "intelligence" || gap.key === "coding" ? `/rankings/${gap.key}/` : `/benchmarks/${gap.key}/`} className="font-semibold hover:underline">
                  {gap.label}
                </Link>
                <div className="gap-track max-[899px]:order-last" role="img" aria-label={`Best closed ${gap.closed.score}, best open ${gap.open.score}`}>
                  <span className="h-[3px] -translate-y-1/2 bg-[var(--band-pick)]" style={{ left: left(Math.min(gap.open.score, gap.closed.score)), width: left(Math.abs(gap.open.score - gap.closed.score)) }} />
                  <span className="size-3.5 -translate-1/2 rounded-full bg-white" style={{ left: left(gap.closed.score) }} />
                  <span className="size-3.5 -translate-1/2 rounded-full bg-[var(--accent-fill)]" style={{ left: left(gap.open.score) }} />
                </div>
                {[gap.closed, gap.open].map((side, index) => (
                  <span key={index} className="truncate max-[899px]:hidden">
                    <Link href={modelHref(side.model.id)} prefetch={false} className="hover:underline">
                      {side.model.name}
                    </Link>{" "}
                    <span className="text-[var(--band-soft)]">{scoreText(side.score)}</span>
                  </span>
                ))}
                <span className="text-right font-semibold">{difference === 0 ? "level" : difference > 0 ? `${difference} ahead` : `${Math.abs(difference)} behind`}</span>
              </div>
            );
          })}
        </div>
        <p className="mt-5 flex flex-wrap gap-x-6 gap-y-1">
          <Link href="/models/?has=open" className="font-semibold underline underline-offset-4">
            All tested open models
          </Link>
          <Link href="/models/?has=open&view=risk" className="font-semibold underline underline-offset-4">
            Which ones can I download?
          </Link>
        </p>
      </div>
    </section>
  );
}

const SCORE_COLUMNS = [...INDEX_BENCHMARKS, ...DOMAIN_BENCHMARKS];

export function Scores() {
  const models = boardModels();
  const rows = [...models].filter((model) => model.scores.intelligence !== undefined).sort((a, b) => smart(b) - smart(a)).slice(0, 15);
  const ranges = Object.fromEntries(
    SCORE_COLUMNS.map((bench) => {
      const values = models.map((model) => model.scores[bench.key]).filter((value): value is number => value !== undefined);
      return [bench.key, { min: Math.min(...values), max: Math.max(...values) }];
    }),
  );
  return (
    <Part
      id="scores"
      title="How solid is the evidence?"
      lede={`One score never tells the whole story. These are the 15 highest-rated models on all ${TESTS} tests: darker is closer to the best result anyone has, and a dash means we have no published result.`}
      action={
        <Link href="/benchmarks/" className="link">
          All models, all tests
        </Link>
      }
    >
      <div className="sheet">
        <table className="plain min-w-[76rem]">
          <thead>
            <tr>
              <th>Model</th>
              {SCORE_COLUMNS.map((bench) => (
                <th key={bench.key} className="text-center!" title={bench.description}>
                  <Link href={`/benchmarks/${bench.key}/`} prefetch={false} className="hover:text-primary hover:underline">
                    {bench.key === "arena" ? "Design" : bench.short}
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((model) => (
              <tr key={model.id}>
                <td>
                  <Named model={model} logo />
                </td>
                {SCORE_COLUMNS.map((bench) => {
                  const value = model.scores[bench.key];
                  const range = ranges[bench.key];
                  if (value === undefined) return <td key={bench.key} className="heat-cell text-faint">—</td>;
                  const heat = (value - range.min) / (range.max - range.min || 1);
                  return (
                    <td key={bench.key} className={value === range.max ? "heat-cell font-semibold text-accent" : "heat-cell"} style={{ background: `color-mix(in srgb, var(--primary) ${Math.round(2 + heat ** 3 * 30)}%, var(--surface))` }}>
                      {scoreText(value, bench.unit === "elo")}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Part>
  );
}

export function Requirements() {
  return (
    <Part id="requirements" title="Start from a requirement" lede="Sometimes one hard requirement settles it. Each line opens the full list with that filter on.">
      <div className="sheet">
        <table className="plain min-w-[58rem]">
          <thead>
            <tr>
              <th>If you need</th>
              <th className="r">Tested models</th>
              <th>Strongest</th>
              <th className="r">Score</th>
              <th className="r">A month</th>
              <th>Cheapest with 70% of that score</th>
              <th className="r">Score</th>
              <th className="r">A month</th>
            </tr>
          </thead>
          <tbody>
            {needRows().map((row) => (
              <tr key={row.href} className="whitespace-nowrap">
                <td>
                  <Link href={row.href} className="link font-semibold">
                    {row.label}
                  </Link>
                </td>
                <td className="r">{row.count}</td>
                <td>
                  <Named model={row.best} logo />
                </td>
                <td className="r">{row.best ? scoreText(row.best.scores.intelligence) : "—"}</td>
                <td className="r">{row.best ? <Cost model={row.best} /> : "—"}</td>
                <td>
                  <Named model={row.value} logo />
                </td>
                <td className="r">{row.value ? scoreText(row.value.scores.intelligence) : "—"}</td>
                <td className="r text-accent">{row.value ? <Cost model={row.value} /> : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Part>
  );
}

export function LabsAndNew() {
  const recent = boardModels()
    .filter((model) => model.scores.intelligence !== undefined && model.released && model.released <= snapshotDay())
    .sort((a, b) => (b.released ?? "").localeCompare(a.released ?? "") || smart(b) - smart(a))
    .slice(0, 12);
  return (
    <div className="wrap part grid gap-x-10 gap-y-12 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <section aria-labelledby="labs-title" className="min-w-0">
        <div className="flex items-end justify-between gap-4">
          <h2 id="labs-title" className="part-title">
            Who is ahead
          </h2>
          <Link href="/labs/" className="link">
            All {n(listLabs().length)} labs
          </Link>
        </div>
        <div className="sheet">
          <table className="plain min-w-[44rem]">
            <thead>
              <tr>
                <th>Lab</th>
                <th>Best model</th>
                <th className="r">Score</th>
                <th>Cheapest rated</th>
                <th className="r">Models</th>
                <th className="r">Open</th>
              </tr>
            </thead>
            <tbody>
              {labRanks(12).map((lab) => (
                <tr key={lab.id} className="whitespace-nowrap">
                  <td>
                    <span className="flex items-center gap-2.5">
                      <BrandLogo brand={lab} size="sm" />
                      <Link href={labHref(lab.id)} prefetch={false} className="link font-semibold">
                        {lab.name}
                      </Link>
                    </span>
                  </td>
                  <td>
                    <Named model={lab.best} />
                  </td>
                  <td className="r font-semibold">{scoreText(lab.best.scores.intelligence)}</td>
                  <td>
                    <Named model={lab.cheapest} />
                  </td>
                  <td className="r">{lab.models}</td>
                  <td className="r">{lab.open}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section aria-labelledby="latest-title" className="min-w-0">
        <div className="flex items-end justify-between gap-4">
          <h2 id="latest-title" className="part-title">
            New and tested
          </h2>
          <span className="flex gap-4">
            <Link href="/rankings/newest/" className="link">
              All releases
            </Link>
            <a href="/changelog.xml" className="link">
              RSS
            </a>
          </span>
        </div>
        <div className="sheet">
          <table className="plain">
            <thead>
              <tr>
                <th>Model</th>
                <th>Released</th>
                <th className="r">Score</th>
                <th className="r max-sm:hidden">In, out per 1M</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((model) => (
                <tr key={model.id}>
                  <td>
                    <Link href={modelHref(model.id)} prefetch={false} className="font-medium hover:text-primary">
                      {model.name}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap text-ink-2">{formatDate(model.released).replace(/, \d{4}$/, "")}</td>
                  <td className="r font-semibold">{scoreText(model.scores.intelligence)}</td>
                  <td className="r whitespace-nowrap text-ink-2 max-sm:hidden">
                    {formatPrice(model.input)}, {formatPrice(model.output)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

/** What is in the catalog, and how fast it is growing. */
export function CatalogSize() {
  const models = listModels();
  const months = releasesByMonth(models, snapshotDay(), 24);
  const peak = Math.max(1, ...months.map((month) => month.count));
  const year = months.slice(-12).reduce((sum, month) => sum + month.count, 0);
  const counts: [string, number, string][] = [
    ["Models", models.length, "/models/?show=all"],
    ["With at least one test score", models.filter((model) => factsFor(model).tests > 0).length, "/models/"],
    ["Labs", listLabs().length, "/labs/"],
    ["Providers", listProviders().length, "/providers/"],
  ];
  return (
    <Part id="catalog" title="Everything, not a shortlist" lede="Picks are only useful if nothing was left out.">
      <div className="mt-5 grid gap-x-12 gap-y-8 md:grid-cols-2 xl:grid-cols-[18rem_minmax(0,1fr)_15rem]">
        <dl>
          {counts.map(([label, value, href]) => (
            <div key={label} className="flex items-baseline justify-between gap-4 border-b border-hairline py-2">
              <dt>
                <Link href={href} className="link">
                  {label}
                </Link>
              </dt>
              <dd className="text-[1.25rem] font-semibold">{n(value)}</dd>
            </div>
          ))}
          <div className="flex items-baseline justify-between gap-4 py-2">
            <dt>Prices from providers</dt>
            <dd className="text-[1.25rem] font-semibold">{n(models.reduce((sum, model) => sum + model.offeringCount, 0))}</dd>
          </div>
        </dl>
        <figure className="flex min-w-0 flex-col md:max-xl:order-last md:max-xl:col-span-2">
          <div className="flex h-40 items-end gap-1 xl:flex-1" role="img" aria-label={`Releases each month: ${months.map((month) => `${month.label} ${month.count}`).join(", ")}`}>
            {months.map((month, index) => (
              <span key={month.key} title={`${month.label}: ${month.count}`} className={index === months.length - 1 ? "flex-1 bg-[var(--accent-fill)]" : "flex-1 bg-[var(--lilac)]"} style={{ height: `${Math.max(2, (month.count / peak) * 100)}%` }} />
            ))}
          </div>
          <div className="mt-1.5 flex justify-between text-[0.8125rem] text-muted" aria-hidden="true">
            <span>{months[0].label.replace(" ", " ’")}</span>
            <span>{months[12].label.replace(" ", " ’")}</span>
            <span>{months[months.length - 1].label.replace(" ", " ’")}</span>
          </div>
          <figcaption className="mt-1 text-ink-2">
            {n(year)} releases in the last 12 months, about {Math.round(year / 52)} a week.
          </figcaption>
        </figure>
        <dl>
          {capabilityShares(models).map((item) => (
            <div key={item.label} className="flex justify-between gap-4 border-b border-hairline py-2 last:border-0">
              <dt className="text-ink-2">{item.label}</dt>
              <dd>
                <span className="font-semibold">{n(item.count)}</span> <span className="text-muted">{share(item.count / item.total)}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </Part>
  );
}

/** Honest answers to what people ask before they commit, with today's numbers in them. */
export function Questions() {
  const models = boardModels();
  const { picks } = lineup(models, JOBS[0], [], null);
  const lead = picks[0]?.model;
  const value = picks.find((pick) => pick.role === "workhorse")?.model;
  const rated = models.filter((model) => model.scores.intelligence !== undefined).length;
  const many = models.filter((model) => model.providers >= 10).length;
  const cached = models.filter((model) => model.cacheRead !== null && model.input > 0 && model.cacheRead <= model.input * 0.25).length;
  const items: [string, ReactNode][] = [
    [
      "Should I just use the strongest model?",
      lead && value ? (
        <>
          Only where mistakes are expensive. {value.name} keeps {share(smart(value) / smart(lead))} of {lead.name}’s score for {share(value.blended / lead.blended)} of the cost, so many teams send most work to the cheaper one and keep the strongest for hard cases.
        </>
      ) : null,
    ],
    [
      "Can I trust the scores?",
      <>
        Treat them as a shortlist. {rated} current models have the main score, and some have only a few other results. Check how many of the {TESTS} tests a model has, then run your own examples on two or three.
      </>,
    ],
    [
      "Why is my real bill different?",
      <>
        List prices ignore how much each model writes. A model that thinks for longer uses more output tokens on the same task. Caching pulls the other way: {cached} tested models charge a quarter or less for repeated input.
      </>,
    ],
    [
      "What if a provider goes down or raises prices?",
      <>
        Choose something others also sell. {many} tested models have ten or more providers, so you can move without changing models. The <Link href="/models/?view=risk" className="link">Risk view</Link> shows this for each one.
      </>,
    ],
    [
      "How often should I look again?",
      <>
        Every quarter is a sensible habit, and whenever a model you use gets a successor. The <Link href="/changelog/" className="link">changelog</Link> lists what moved.
      </>,
    ],
    [
      "What can’t OneAtlas tell me?",
      <>Speed, uptime, where your data is processed, and how a model does on your own task. Ask the provider for the first three, and test the last one yourself.</>,
    ],
  ];
  return (
    <Part id="questions" title="Before you commit" lede="What people ask between seeing a pick and signing for it.">
      <dl className="mt-4 grid gap-x-12 md:grid-cols-2 xl:grid-cols-3">
        {items.map(([question, reply]) => (
          <div key={question} className="border-t border-line py-4">
            <dt className="text-[1.0625rem] font-semibold">{question}</dt>
            <dd className="mt-1.5 leading-relaxed text-ink-2">{reply}</dd>
          </div>
        ))}
      </dl>
    </Part>
  );
}

export function ForDevelopers() {
  return (
    <section id="api" aria-labelledby="api-title" className="wrap part grid gap-x-12 gap-y-5 lg:grid-cols-2">
      <div>
        <h2 id="api-title" className="part-title">
          Use the same data in your code
        </h2>
        <p className="part-lede">Everything on this site is a free JSON API with no key. Filter by price, context, or feature, and let your router pick the model.</p>
        <p className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link href="/docs/" className="btn btn-primary">
            Read the docs
          </Link>
          <a href="/v1/models.json" className="link">
            Open models.json
          </a>
          <a href="/v1/pricing.json" className="link">
            Open pricing.json
          </a>
        </p>
      </div>
      <CodeBlock label="Open reasoning models with 128K context" code={`curl "https://oneatlas.dev/v1/models.json?open_weights=true&reasoning=true&min_context=128000&limit=20"`} />
    </section>
  );
}
