"use client";

import Link from "@/components/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { formatBill, modelHref } from "@/lib/format";
import { ELO_FLOOR, type Job } from "@/lib/picks";
import type { ChartModel } from "@/lib/slim";
import { scoreText } from "@/lib/verdict";

/*
 * Score against monthly cost. The line steps through the best score at each price, so any model on
 * it is the most you can get for the money. Names appear where there is room for them.
 */

type Box = { l: number; t: number; r: number; b: number };
const hit = (a: Box, b: Box) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
const PAD = { top: 20, right: 8, bottom: 26, left: 32 };

/** Going up in price, each model that beats everything cheaper. */
function bestBuys(byPrice: ChartModel[], job: Job) {
  const buys: ChartModel[] = [];
  for (const model of byPrice) {
    const last = buys[buys.length - 1];
    if (!last || (model.scores[job.metric] ?? 0) > (last.scores[job.metric] ?? 0)) buys.push(model);
  }
  return buys;
}

export function FrontierChart({ models, fit = null, job, volume, featured, active, onActive, className }: { models: ChartModel[]; /** Models that pass the filters. The rest fade, and the line ignores them. */ fit?: ReadonlySet<string> | null; job: Job; volume: number; /** Always named, and drawn in coral. */ featured: string[]; active: string | null; onActive: (id: string | null) => void; className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 500, h: 460 });

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const rated = useMemo(() => models.filter((model) => model.scores[job.metric] !== undefined).sort((a, b) => a.blended - b.blended), [job, models]);
  const buys = useMemo(() => bestBuys(fit ? rated.filter((model) => fit.has(model.id)) : rated, job), [fit, job, rated]);
  // Worked out once per size and list, so moving over the chart does not lay it out again.
  const { x, y, at, path, levels, prices, marked, onLine, names, points } = useMemo(() => {
    const logs = rated.map((model) => Math.log10(model.blended));
    const x0 = Math.min(...logs) - 0.12;
    const x1 = Math.max(...logs) + 0.12;
    const floor = job.elo ? ELO_FLOOR : 0;
    const top = Math.max(...rated.map((model) => model.scores[job.metric] ?? 0));
    const ceiling = top + (top - floor) * 0.08;
    // Rounded, because server and browser can differ in the last digits of a logarithm.
    const x = (price: number) => Math.round((PAD.left + ((Math.log10(price) - x0) / (x1 - x0)) * (size.w - PAD.left - PAD.right)) * 10) / 10;
    const y = (score: number) => Math.round((size.h - PAD.bottom - (Math.max(0, score - floor) / (ceiling - floor)) * (size.h - PAD.top - PAD.bottom)) * 10) / 10;
    const at = (model: ChartModel) => ({ x: x(model.blended), y: y(model.scores[job.metric] ?? 0) });

    const path = buys.map((model, index) => (index === 0 ? `M${at(model).x} ${at(model).y}` : `H${at(model).x}V${at(model).y}`)).join("") + (buys.length ? `H${size.w - PAD.right}` : "");
    const step = job.elo ? 200 : top > 80 ? 25 : 20;
    const levels = Array.from({ length: Math.floor((ceiling - floor) / step) + 1 }, (_, index) => floor + index * step);
    const prices = [0.01, 0.1, 1, 10, 100].filter((price) => x(price) > PAD.left + 8 && x(price) < size.w - 30);

    const marked = new Set(featured);
    const onLine = new Set(buys.map((model) => model.id));
    const taken: Box[] = [...buys, ...rated.filter((model) => marked.has(model.id))].map((model) => ({ l: at(model).x - 5, r: at(model).x + 5, t: at(model).y - 5, b: at(model).y + 5 }));
    const names = [...featured.map((id) => rated.find((model) => model.id === id)).filter((model): model is ChartModel => Boolean(model)), ...[...buys].reverse().filter((model) => !marked.has(model.id))].flatMap((model) => {
      const point = at(model);
      const width = model.name.length * (marked.has(model.id) ? 6.9 : 6.4) + 6;
      const spots = [
        { side: "l", box: { l: point.x - 10 - width, r: point.x - 8, t: point.y - 22, b: point.y - 2 } },
        { side: "r", box: { l: point.x + 9, r: point.x + 11 + width, t: point.y - 2, b: point.y + 18 } },
        { side: "r", box: { l: point.x + 9, r: point.x + 11 + width, t: point.y - 22, b: point.y - 2 } },
        { side: "l", box: { l: point.x - 10 - width, r: point.x - 8, t: point.y + 2, b: point.y + 22 } },
        { side: "l", box: { l: point.x - width / 2, r: point.x + width / 2, t: point.y + 10, b: point.y + 30 } },
        { side: "r", box: { l: size.w - width - 2, r: size.w - 2, t: point.y + 9, b: point.y + 29 } },
        { side: "r", box: { l: size.w - width - 2, r: size.w - 2, t: point.y - 30, b: point.y - 10 } },
      ].filter((item) => item.box.l > PAD.left - 30 && item.box.r < size.w && item.box.l - point.x < 40 && point.x - item.box.r < 40);
      const crowd = (box: Box) => taken.filter((other) => hit(box, other)).length;
      const spot = spots.find((item) => crowd(item.box) === 0) ?? (marked.has(model.id) ? spots.toSorted((a, b) => crowd(a.box) - crowd(b.box))[0] : undefined);
      if (!spot) return [];
      taken.push(spot.box);
      return [{ model, side: spot.side, left: spot.box.l, right: size.w - spot.box.r, top: spot.box.t }];
    });
    const points = rated.map((model) => ({ model, point: at(model) }));

    return { x, y, at, path, levels, prices, marked, onLine, names, points };
  }, [buys, featured, job, rated, size.h, size.w]);

  const shown = rated.find((model) => model.id === active);
  const tip = shown ? at(shown) : null;

  return (
    <div ref={root} className={cn("relative overflow-x-clip", className)} onMouseLeave={() => onActive(null)} role="group" aria-label={`${rated.length} models by monthly cost and ${job.test}`}>
      <svg width={size.w} height={size.h} className="absolute inset-0" aria-hidden="true">
        {levels.map((level) => (
          <path key={level} d={`M${PAD.left} ${y(level)}H${size.w - PAD.right}`} stroke="var(--hairline)" />
        ))}
        <path d={path} fill="none" stroke="var(--primary)" strokeWidth="2" />
      </svg>
      {levels.map((level) => (
        <span key={level} aria-hidden="true" className="absolute left-0 w-6 -translate-y-1/2 text-right text-[0.75rem] text-muted" style={{ top: y(level) }}>
          {level >= 1000 ? `${level / 1000}K` : level}
        </span>
      ))}
      {prices.map((price, index) => (
        <span key={price} aria-hidden="true" className="absolute bottom-0 -translate-x-1/2 text-[0.75rem] whitespace-nowrap text-muted" style={{ left: x(price) }}>
          {formatBill((price * volume) / 1_000_000)}
          {index === prices.length - 1 && size.w > 500 ? " a month" : ""}
        </span>
      ))}
      {points.map(({ model, point }) => {
        const strong = marked.has(model.id);
        return (
          <Link
            key={model.id}
            href={modelHref(model.id)}
            prefetch={false}
            tabIndex={strong ? 0 : -1}
            aria-label={`${model.name}, ${scoreText(model.scores[job.metric], job.elo)}, ${formatBill((model.blended * volume) / 1_000_000)} a month`}
            className="dot"
            data-on={model.id === active}
            data-out={fit !== null && !fit.has(model.id)}
            data-kind={strong ? "pick" : onLine.has(model.id) ? "line" : undefined}
            style={{ transform: `translate(${point.x}px, ${point.y}px)` }}
            onMouseEnter={() => onActive(model.id)}
            onFocus={() => onActive(model.id)}
            onBlur={() => onActive(null)}
          />
        );
      })}
      {names.map((name) => (
        <span
          key={name.model.id}
          aria-hidden="true"
          className={cn("pointer-events-none absolute text-[0.75rem] leading-5 whitespace-nowrap", marked.has(name.model.id) ? "font-semibold text-ink" : "text-muted", active && active !== name.model.id && "opacity-30")}
          style={name.side === "l" ? { right: name.right, top: name.top } : { left: name.left, top: name.top }}
        >
          {name.model.name}
        </span>
      ))}
      {shown && tip ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-10 w-56 rounded bg-surface px-3 py-2 shadow-[var(--shadow-pop)]"
          style={{ ...(tip.x > size.w / 2 ? { right: size.w - tip.x + 14 } : { left: tip.x + 14 }), ...(tip.y < size.h / 2 ? { top: tip.y + 10 } : { bottom: size.h - tip.y + 10 }) }}
        >
          <p className="font-medium">{shown.name}</p>
          <p className="text-[0.875rem] text-muted">{shown.lab.name}</p>
          <p className="mt-1.5 text-[0.875rem]">
            {scoreText(shown.scores[job.metric], job.elo)}, {formatBill((shown.blended * volume) / 1_000_000)} a month
          </p>
        </div>
      ) : null}
    </div>
  );
}
