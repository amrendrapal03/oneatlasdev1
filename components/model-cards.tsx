"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { BrandLogo, BrandStack } from "@/components/brand-logo";
import { ArrowIcon, CheckIcon, ModalityIcon } from "@/components/icons";
import { cn } from "@/lib/cn";
import { formatDate, formatMonth, formatPrice, formatScore, formatTokens, MODALITY_LABEL, modelHref, typeLabel } from "@/lib/format";
import type { Brand, ModelRow } from "@/lib/types";

const CARD_H = 272;
const GAP = 12;


function columnsFor(width: number) {
  if (width >= 1500) return 4;
  if (width >= 980) return 3;
  if (width >= 660) return 2;
  return 1;
}

function useCardWindow(count: number, resetKey: string) {
  const ref = useRef<HTMLDivElement>(null);
  const [cols, setCols] = useState(3);
  const [range, setRange] = useState({ start: 0, end: 10 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    const measure = () => {
      const next = columnsFor(el.clientWidth);
      setCols((prev) => (prev === next ? prev : next));
      const above = Math.max(0, -el.getBoundingClientRect().top);
      const stride = CARD_H + GAP;
      const start = Math.max(0, Math.floor(above / stride) - 3);
      const end = Math.min(Math.ceil(count / next), Math.ceil((above + window.innerHeight) / stride) + 3);
      setRange((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
    };
    measure();
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    window.addEventListener("scroll", schedule, { passive: true });
    const observer = new ResizeObserver(schedule);
    observer.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      observer.disconnect();
    };
  }, [count, resetKey]);

  return { ref, cols, ...range };
}

export function CardGrid({
  rows,
  labs,
  providers,
  resetKey,
}: {
  rows: ModelRow[];
  labs: Record<string, Brand>;
  providers: Record<string, Brand>;
  resetKey: string;
}) {
  const { ref, cols, start, end } = useCardWindow(rows.length, resetKey);
  const lines = Math.ceil(rows.length / cols);
  const topScore = useMemo(() => Math.max(...rows.map((row) => row.intelligence ?? 0), 1), [rows]);

  return (
    <div ref={ref} className="relative" style={{ height: lines * (CARD_H + GAP) - GAP }}>
      <ol aria-label="Models" className="contents">
        {rows.slice(start * cols, end * cols).map((row, offset) => {
          const index = start * cols + offset;
          const line = Math.floor(index / cols);
          const col = index % cols;
          return (
            <li
              key={row.id}
              className="absolute"
              style={{
                top: line * (CARD_H + GAP),
                height: CARD_H,
                left: `calc(${col} * ((100% - ${(cols - 1) * GAP}px) / ${cols} + ${GAP}px))`,
                width: `calc((100% - ${(cols - 1) * GAP}px) / ${cols})`,
              }}
            >
              <ModelCard row={row} lab={labs[row.lab] ?? { id: row.lab, name: row.lab, logo: false }} providers={providers} topScore={topScore} />
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Feature({ label, value, hint }: { label: string; value: boolean | null; hint: string }) {
  return (
    <span className={cn("feat", value === true && "feat-on", value === null && "feat-unknown")} title={`${hint}: ${value === null ? "unknown" : value ? "yes" : "no"}`}>
      {value === true ? <CheckIcon size={11} /> : null}
      {label}
      <span className="sr-only">{value === null ? " unknown" : value ? " yes" : " no"}</span>
    </span>
  );
}

function Metric({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="metric-label">{label}</dt>
      <dd className="mono mt-0.5 truncate text-[0.84rem] font-medium tracking-[-0.02em]">{children}</dd>
    </div>
  );
}

function Modality({ list }: { list: string[] }) {
  if (list.length === 0) return <span className="text-faint">—</span>;
  return (
    <span className="inline-flex items-center gap-1" aria-label={list.map((kind) => MODALITY_LABEL[kind] ?? kind).join(", ")}>
      {list.map((kind) => (
        <span key={kind} title={MODALITY_LABEL[kind] ?? kind}>
          <ModalityIcon kind={kind} size={13} />
        </span>
      ))}
    </span>
  );
}

const faint = (text: string) => <span className={text === "—" ? "text-faint" : undefined}>{text}</span>;

function ModelCard({
  row,
  lab,
  providers,
  topScore,
}: {
  row: ModelRow;
  lab: Brand;
  providers: Record<string, Brand>;
  topScore: number;
}) {
  const free = row.cost.input === 0 && row.cost.output === 0;
  return (
    <Link href={modelHref(row.id)} prefetch={false} className="mcard group" aria-label={`${row.name} by ${lab.name}`}>
      <div className="flex items-start gap-3">
        <BrandLogo brand={lab} size="lg" />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[0.95rem] leading-5 font-semibold tracking-[-0.02em] group-hover:text-accent">{row.name}</h3>
          <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[0.74rem] text-muted">
            <span className="truncate">{lab.name}</span>
            {row.family ? (
              <>
                <span className="text-faint">·</span>
                <span className="mono truncate text-[0.7rem]">{row.family}</span>
              </>
            ) : null}
          </p>
        </div>
        <span className="flex shrink-0 flex-col items-end gap-1">
          {row.openWeights === null ? null : row.openWeights ? <span className="tag tag-accent">Open weights</span> : <span className="tag">Closed</span>}
          {row.status === "deprecated" ? <span className="tag tag-warn">Deprecated</span> : row.type !== "text" ? <span className="tag">{typeLabel(row.type)}</span> : null}
        </span>
      </div>

      <div className="mt-3 flex items-center gap-2 text-[0.72rem] text-ink-2">
        <span className="metric-label">In</span>
        <Modality list={row.input} />
        <ArrowIcon size={11} className="text-faint" />
        <span className="metric-label">Out</span>
        <Modality list={row.output} />
        <span className="ml-auto text-[0.7rem] text-muted" title="Training data cutoff">
          {row.knowledge ? `Knowledge ${formatMonth(row.knowledge)}` : null}
        </span>
      </div>

      <div className="mt-2.5 flex gap-1 overflow-hidden">
        <Feature label="Reasoning" value={row.reasoning} hint="Reasoning" />
        <Feature label="Tools" value={row.toolCall} hint="Tool calling" />
        <Feature label="JSON" value={row.structuredOutput} hint="Structured output" />
        <Feature label="Temp" value={row.temperature} hint="Temperature control" />
        <Feature label="Files" value={row.attachment} hint="File attachments" />
      </div>

      <dl className="metrics mt-3">
        <Metric label="Context">{faint(formatTokens(row.context))}</Metric>
        <Metric label="Max output">{faint(formatTokens(row.outputLimit))}</Metric>
        <Metric label="Input $/M">{free ? <span className="text-accent">Free</span> : faint(formatPrice(row.cost.input))}</Metric>
        <Metric label="Output $/M">{free ? <span className="text-accent">Free</span> : faint(formatPrice(row.cost.output))}</Metric>
        <Metric label="Intelligence">
          {row.intelligence === null ? (
            <span className="text-faint">—</span>
          ) : (
            <span className="flex items-center gap-1.5">
              {formatScore(row.intelligence)}
              <span className="h-1 w-8 overflow-hidden rounded-full bg-sunken" aria-hidden="true">
                <span className={cn("block h-full rounded-full", row.intelligence === topScore ? "bg-accent" : "bg-ink")} style={{ width: `${(row.intelligence / topScore) * 100}%` }} />
              </span>
            </span>
          )}
        </Metric>
        <Metric label="Coding">{faint(formatScore(row.coding))}</Metric>
        <Metric label="Cache read">{faint(formatPrice(row.cost.cacheRead))}</Metric>
        <Metric label="Lowest in">{faint(formatPrice(row.lowestInput))}</Metric>
      </dl>

      <div className="mt-auto flex items-center gap-2 border-t border-hairline pt-2.5 text-[0.72rem] text-muted">
        <BrandStack brands={row.providers.slice(0, 4).map((id) => providers[id] ?? { id, name: id, logo: false })} size="xs" />
        <span className="shrink-0 whitespace-nowrap">
          <span className="mono text-ink-2">{row.providerCount}</span> {row.providerCount === 1 ? "provider" : "providers"}
        </span>
        <span className="ml-auto min-w-0 truncate text-right" title={`Released ${formatDate(row.releaseDate)}, updated ${formatDate(row.lastUpdated)}`}>
          {row.lastUpdated && row.lastUpdated !== row.releaseDate ? <span className="text-faint">Updated {formatDate(row.lastUpdated)} · </span> : null}
          {formatDate(row.releaseDate)}
        </span>
      </div>
    </Link>
  );
}
