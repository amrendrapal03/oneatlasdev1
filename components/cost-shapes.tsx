"use client";

import Link from "@/components/link";
import { useMemo, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { VolumeControl } from "@/components/volume-control";
import { cn } from "@/lib/cn";
import { formatBill, modelHref } from "@/lib/format";
import type { BoardModel } from "@/lib/picks";
import { shapeCost, SHAPES } from "@/lib/shapes";
import { scoreText } from "@/lib/verdict";
import { useVolume } from "@/lib/workload";

export function CostShapes({ models }: { models: BoardModel[] }) {
  const volume = useVolume();
  const [sort, setSort] = useState<string>("score");
  const rows = useMemo(() => {
    const shape = SHAPES.find((item) => item.id === sort);
    const value = (model: BoardModel) => (shape ? (shapeCost(model, shape) ?? Infinity) : -(model.scores.intelligence ?? 0));
    return [...models].sort((a, b) => value(a) - value(b) || (b.scores.intelligence ?? 0) - (a.scores.intelligence ?? 0));
  }, [models, sort]);
  const ranges = SHAPES.map((shape) => {
    const values = models.map((model) => shapeCost(model, shape)).filter((value): value is number => value !== null && value > 0).map(Math.log);
    return { min: Math.min(...values), max: Math.max(...values) };
  });

  return (
    <>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-8 gap-y-2">
        <VolumeControl align="left" />
        <p className="text-[0.875rem] text-muted">Press a heading to sort. Darker costs more.</p>
      </div>
      <div className="sheet mt-2!">
        <table className="plain min-w-[62rem]">
          <thead>
            <tr>
              <th className="w-64">Model</th>
              <th className="r">
                <button type="button" onClick={() => setSort("score")} aria-pressed={sort === "score"} className={cn(sort === "score" && "font-semibold text-primary")}>
                  Score
                </button>
              </th>
              {SHAPES.map((shape) => (
                <th key={shape.id} className="text-center!">
                  <button type="button" onClick={() => setSort(shape.id)} aria-pressed={sort === shape.id} className="leading-tight">
                    <span className={cn("block font-semibold", sort === shape.id ? "text-primary" : "text-ink")}>{shape.label}</span>
                    <span className="block">{shape.note}</span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((model) => (
              <tr key={model.id}>
                <td>
                  <span className="flex items-center gap-2.5 whitespace-nowrap">
                    <BrandLogo brand={model.lab} size="sm" />
                    <Link href={modelHref(model.id)} prefetch={false} className="font-medium hover:text-primary">
                      {model.name}
                    </Link>
                    {model.open ? <span className="text-[0.8125rem] text-muted">open</span> : null}
                  </span>
                </td>
                <td className="r">{scoreText(model.scores.intelligence)}</td>
                {SHAPES.map((shape, index) => {
                  const cost = shapeCost(model, shape);
                  const heat = cost ? (Math.log(cost) - ranges[index].min) / (ranges[index].max - ranges[index].min || 1) : 0;
                  return (
                    <td key={shape.id} className="heat-cell" style={{ background: cost === null ? undefined : `color-mix(in srgb, var(--primary) ${Math.round(3 + heat * 27)}%, var(--surface))` }}>
                      {cost === null ? <span className="text-muted">No batch price</span> : <span className="font-semibold">{formatBill((cost * volume) / 1_000_000)}</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
