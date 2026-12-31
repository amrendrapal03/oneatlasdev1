"use client";

import Link from "next/link";
import { useState } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { FrontierChart } from "@/components/frontier-chart";
import { VolumeControl } from "@/components/volume-control";
import { cn } from "@/lib/cn";
import { compareHref } from "@/lib/compare-href";
import { formatBill, modelHref } from "@/lib/format";
import type { LeaderPick } from "@/lib/leaders";
import type { Job, PickModel } from "@/lib/picks";
import { scoreText } from "@/lib/verdict";
import { useVolume } from "@/lib/workload";

/** Which one to choose from this board, beside where everyone stands on score and cost. */
export function LeaderStage({ picks, field, job, title }: { picks: LeaderPick[]; field: PickModel[]; job: Job; title: string }) {
  const volume = useVolume();
  const [active, setActive] = useState<string | null>(null);
  if (picks.length === 0) return null;
  return (
    <section aria-label="Which one to choose" className="stage mb-8">
      <div className="min-w-0">
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 border-b border-line px-4 py-1.5">
          <h2 className="font-semibold whitespace-nowrap">Which one to choose</h2>
          <VolumeControl label="At" />
        </div>
        <ul>
          {picks.map(({ tag, why, model, value }) => (
            <li key={model.id} className={cn("grid grid-cols-[minmax(0,1fr)_3.5rem_4.5rem] items-center gap-3 border-b border-hairline px-4 py-2 last:border-0", active === model.id && "board-on")} onMouseEnter={() => setActive(model.id)} onMouseLeave={() => setActive(null)}>
              <span className="flex min-w-0 items-center gap-3">
                <BrandLogo brand={model.lab} size="sm" />
                <span className="min-w-0">
                  <span className="block text-[0.8125rem] font-semibold text-accent">{tag}</span>
                  <Link href={modelHref(model.id)} prefetch={false} className="block truncate text-[1.0625rem] leading-tight font-semibold hover:text-primary">
                    {model.name}
                  </Link>
                  <span className="block truncate text-[0.8125rem] text-ink-2">{why}</span>
                </span>
              </span>
              <span className="text-right font-semibold">{scoreText(value, job.elo)}</span>
              <span className="text-right">{formatBill((model.blended * volume) / 1_000_000)}</span>
            </li>
          ))}
        </ul>
        {picks.length > 1 ? (
          <p className="border-t border-hairline px-4 py-3">
            <Link href={compareHref(picks.slice(0, 4).map((pick) => pick.model.id))} className="btn btn-primary">
              Compare these {Math.min(4, picks.length)}
            </Link>
          </p>
        ) : null}
      </div>
      <div className="stage-side">
        <div className="flex h-11 items-center justify-between gap-4 border-b border-line">
          <h2 className="truncate font-semibold">{title}</h2>
          <p className="shrink-0 text-[0.8125rem] text-muted">{field.length} models</p>
        </div>
        <FrontierChart models={field} job={job} volume={volume} featured={picks.map((pick) => pick.model.id)} active={active} onActive={setActive} className="mt-2 h-80 xl:h-auto xl:min-h-80 xl:flex-1" />
        <p className="pt-2 pb-3 text-[0.8125rem] text-muted">The line is the best score at each price. Hover a point to see which model it is.</p>
      </div>
    </section>
  );
}
