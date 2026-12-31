"use client";

import Link from "@/components/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@/components/brand-logo";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/cn";
import { compareHref, MAX_PICKS, setPicks, togglePick, usePicks, type Pick } from "@/lib/compare-store";

/** Follows people across the site while they collect models to compare. */
export function CompareTray() {
  const picks = usePicks();
  const pathname = usePathname();
  if (picks.length === 0 || pathname.startsWith("/compare")) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[5rem] z-40 flex justify-center px-3 lg:bottom-5">
      <section aria-label="Models to compare" className="pop pointer-events-auto flex max-w-full items-center gap-2 py-2 pr-2 pl-3">
        <ul className="flex min-w-0 items-center gap-1.5">
          {picks.map((pick) => (
            <li key={pick.id} className="flex min-w-0 items-center gap-2 py-1 pr-1">
              <BrandLogo brand={pick.lab} size="sm" />
              <span className="hidden max-w-32 truncate text-[0.8125rem] font-medium lg:block">{pick.name}</span>
              <button
                type="button"
                onClick={() => togglePick(pick)}
                aria-label={`Remove ${pick.name} from comparison`}
                className="inline-flex size-6 items-center justify-center rounded text-muted hover:bg-container-high hover:text-ink"
              >
                <Icon name="close" size={12} />
              </button>
            </li>
          ))}
        </ul>
        {picks.length > 1 ? (
          <Link href={compareHref(picks.map((pick) => pick.id))} className="btn btn-primary">
            Compare {picks.length}
          </Link>
        ) : (
          <span className="px-2 text-[0.8125rem] whitespace-nowrap text-muted">Add another to compare</span>
        )}
        <button type="button" onClick={() => setPicks([])} aria-label="Clear comparison" className="icon-btn max-sm:hidden">
          <Icon name="close" />
        </button>
      </section>
    </div>
  );
}

export function CompareToggle({ pick, full = false }: { pick: Pick; full?: boolean }) {
  const picks = usePicks();
  const on = picks.some((item) => item.id === pick.id);
  const locked = !on && picks.length >= MAX_PICKS;
  const label = on ? `Remove ${pick.name} from comparison` : locked ? `Comparison is full (${MAX_PICKS} models)` : `Add ${pick.name} to comparison`;

  if (full) {
    return (
      <button type="button" onClick={() => togglePick(pick)} disabled={locked} aria-pressed={on} title={label} className={cn("btn", on ? "btn-outline" : "btn-outline")}>
        <Icon name={on ? "check" : "plus"} />
        {on ? "Added to compare" : "Compare"}
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={() => togglePick(pick)}
      disabled={locked}
      aria-pressed={on}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex size-5 shrink-0 items-center justify-center rounded-[2px] border disabled:cursor-default disabled:opacity-30",
        on ? "border-primary bg-primary text-on-primary" : "border-line text-transparent hover:border-primary hover:text-primary",
      )}
    >
      <Icon name={on ? "check" : "plus"} size={12} strokeWidth={on ? 2 : 1.5} />
    </button>
  );
}
