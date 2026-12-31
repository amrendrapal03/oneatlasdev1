import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { MonthCount, Share } from "@/lib/insights";

const TONES = ["oat", "sky", "olive", "heather", "cactus"] as const;
export type TileTone = (typeof TONES)[number];

/** Stable tone per id, so every lab keeps its own tile color. */
export function toneFor(id: string): TileTone {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return TONES[hash % TONES.length];
}

/** At-a-glance panel: headline counts, releases per month, and capability coverage. */
export function HeroInsights({
  tone = "oat",
  stats,
  releases,
  shares,
  className,
}: {
  tone?: TileTone;
  stats: readonly (readonly [string, string | number])[];
  releases: MonthCount[];
  shares: Share[];
  className?: string;
}) {
  const peak = Math.max(1, ...releases.map((month) => month.count));
  const yearTotal = releases.reduce((sum, month) => sum + month.count, 0);
  const last = releases.at(-1);

  return (
    <figure className={cn("tile insight", className)} data-tone={tone}>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="flex min-w-0 flex-col-reverse">
            <dt className="mt-1 truncate text-[0.72rem] font-medium opacity-70">{label}</dt>
            <dd className="serif text-[1.35rem] leading-none tracking-[-0.02em] sm:text-[1.6rem]">
              {typeof value === "number" ? value.toLocaleString("en-US") : value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="insight-grid">
        <section className="insight-panel">
          <header className="flex items-baseline justify-between gap-2">
            <h2 className="insight-label">Releases per month</h2>
            <span className="text-[0.72rem] opacity-70">
              <span className="serif text-[1rem] opacity-100">{yearTotal}</span> in 12 mo
            </span>
          </header>
          <div className="bars" role="img" aria-label={`Model releases per month: ${releases.map((month) => `${month.label} ${month.count}`).join(", ")}`}>
            {releases.map((month) => (
              <span key={month.key} className="bar-col flex flex-col items-center justify-end" title={`${month.label}: ${month.count}`}>
                <span className="mb-0.5 hidden text-[0.54rem] leading-none mono opacity-70 sm:block">{month.count || ""}</span>
                <span className={cn("bar w-full", month === last && "bar-now", month.count === peak && "bar-peak")} style={{ height: `${Math.max(4, (month.count / peak) * 100)}%` }} />
              </span>
            ))}
          </div>
          <div className="mt-1.5 grid grid-cols-12 gap-0.5 text-center text-[0.5rem] opacity-65 sm:gap-1 sm:text-[0.56rem]" aria-hidden="true">
            {releases.map((month) => (
              <span key={month.key} className="truncate">
                <span className="sm:hidden">{month.label[0]}</span>
                <span className="hidden sm:inline">{month.label.split(" ")[0]}</span>
              </span>
            ))}
          </div>
        </section>

        <section className="insight-panel">
          <h2 className="insight-label">Capability coverage</h2>
          <ul className="mt-2.5 flex flex-col gap-2.5">
            {shares.map((share) => {
              const percent = share.total ? Math.round((share.count / share.total) * 100) : 0;
              return (
                <li key={share.label}>
                  <div className="flex items-baseline justify-between text-[0.74rem]">
                    <span className="font-medium">{share.label}</span>
                    <span className="mono opacity-75">{percent}%</span>
                  </div>
                  <span className="meter" aria-hidden="true">
                    <span style={{ width: `${percent}%` }} />
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </figure>
  );
}

export function HeroActions({ children }: { children: ReactNode }) {
  return <div className="mt-6 flex flex-wrap items-center gap-2.5">{children}</div>;
}
