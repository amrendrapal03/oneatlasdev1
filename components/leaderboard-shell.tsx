import Link from "@/components/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/icons";
import { arenaBenchmarks, DOMAIN_BENCHMARKS, INDEX_BENCHMARKS } from "@/lib/benchmarks";
import { listModels } from "@/lib/data";
import { boardHref, BOARDS } from "@/lib/rankings";

type RailItem = { href: string; label: string };
type RailGroup = { title: string; items: RailItem[]; collapsed?: boolean };
type Section = "rankings" | "benchmarks";

const board = (key: string): RailItem => ({ href: boardHref(key), label: BOARDS.find((item) => item.key === key)?.label ?? key });

function groups(section: Section): RailGroup[] {
  if (section === "rankings") {
    return [
      { title: "Quality", items: [{ href: "/rankings/", label: "All rankings" }, ...["intelligence", "coding", "agents", "design"].map(board)] },
      { title: "Price, size, and reach", items: ["value", "cheapest", "context", "reach", "newest"].map(board) },
    ];
  }
  return [
    { title: "Main scores", items: [{ href: "/benchmarks/", label: "All scores together" }, ...INDEX_BENCHMARKS.map((bench) => ({ href: `/benchmarks/${bench.key}/`, label: bench.short }))] },
    { title: "Fields and public tests", items: DOMAIN_BENCHMARKS.map((bench) => ({ href: `/benchmarks/${bench.key}/`, label: bench.label })) },
    { title: "Design by category", collapsed: true, items: arenaBenchmarks(listModels()).map((bench) => ({ href: `/benchmarks/${bench.key}/`, label: bench.short })) },
  ];
}

/** Every leaderboard page: one list of boards on the left, the chosen board on the right. */
export function LeaderboardShell({ section, current, intro, children }: { section: Section; current: string; intro: ReactNode; children: ReactNode }) {
  const all = groups(section);
  const active = all.find((group) => group.items.some((item) => item.href === current)) ?? all[0];
  return (
    <div className="wrap">
      {intro}
      <div className="shell">
        <aside className="max-lg:hidden">
          <nav aria-label={section === "rankings" ? "Rankings" : "Benchmarks"} className="sticky top-16 max-h-[calc(100dvh-5rem)] overflow-y-auto pb-6 [scrollbar-width:thin]">
            {all.map((group) =>
              group.collapsed ? (
                <details key={group.title} open={group === active} className="group mt-4">
                  <summary className="flex list-none items-center justify-between pr-3 pb-1 font-semibold [&::-webkit-details-marker]:hidden">
                    {group.title}
                    <span className="flex items-center gap-1.5">
                      <span className="num font-normal">{group.items.length}</span>
                      <Icon name="down" size={14} className="transition-transform group-open:rotate-180" />
                    </span>
                  </summary>
                  <RailList items={group.items} current={current} />
                </details>
              ) : (
                <div key={group.title} className="mt-4 first:mt-0">
                  <h2 className="pb-1 font-semibold">{group.title}</h2>
                  <RailList items={group.items} current={current} />
                </div>
              ),
            )}
          </nav>
        </aside>

        <div className="min-w-0">
          <div className="lg:hidden">
            <div className="tabs strip -mx-5 border-b border-hairline px-5 md:mx-0 md:px-0">
              {all.map((group) => (
                <Link key={group.title} href={group.items[0].href} className="tab" aria-current={group === active ? "page" : undefined}>
                  {group.title}
                </Link>
              ))}
            </div>
            <nav aria-label={active.title} className="strip -mx-5 flex gap-1 px-5 pt-2 pb-4 md:-mx-8 md:px-8">
              {active.items.map((item) => (
                <Link key={item.href} href={item.href} className="chip" data-on={item.href === current} aria-current={item.href === current ? "page" : undefined}>
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

function RailList({ items, current }: { items: RailItem[]; current: string }) {
  return (
    <ul>
      {items.map((item) => (
        <li key={item.href}>
          <Link href={item.href} aria-current={item.href === current ? "page" : undefined} className="rail-link">
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
