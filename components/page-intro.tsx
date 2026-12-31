import type { ReactNode } from "react";
import Link from "@/components/link";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/cn";

export type Crumb = { href?: string; label: string };

export function Crumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-[0.875rem] text-[var(--band-soft)]">
      <ol className="flex flex-wrap items-center gap-1">
        {items.map((item, index) => (
          <li key={`${item.label}-${index}`} className="flex min-w-0 items-center gap-1">
            {index > 0 ? <Icon name="right" size={12} /> : null}
            {item.href ? (
              <Link href={item.href} prefetch={true} className="hover:text-white">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="truncate">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export type HeadStat = { label: string; value: string };

/** Counts as a line of text: "344 labs, 5,358 models". */
export function Stats({ items, className }: { items: readonly HeadStat[]; className?: string }) {
  return (
    <p className={cn("text-[var(--band-soft)]", className)}>
      {items.map((stat, index) => (
        <span key={stat.label}>
          {index > 0 ? ", " : ""}
          <span className="font-semibold text-white">{stat.value}</span> {stat.label.charAt(0).toLowerCase() + stat.label.slice(1)}
        </span>
      ))}
    </p>
  );
}

/** The band that opens every page: where you are, what it is, and one line about it. */
export function PageIntro({
  title,
  description,
  stats,
  crumbs,
  tabs,
  aside,
  children,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  stats?: HeadStat[];
  crumbs?: Crumb[];
  tabs?: ReactNode;
  aside?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("band bleed mb-6", className)}>
      <div className="wrap">
        {tabs}
        <div className={cn("flex flex-wrap items-end justify-between gap-x-10 gap-y-3 pb-5", tabs ? "pt-4" : "pt-5")}>
          <div className="min-w-0">
            {crumbs ? <Crumbs items={crumbs} /> : null}
            <h1 className={cn("page-title", crumbs && "mt-1.5")}>{title}</h1>
            {description ? <p className="mt-1.5 max-w-[66rem] text-[var(--band-soft)]">{description}</p> : null}
          </div>
          {stats ? <Stats items={stats} /> : null}
          {aside}
        </div>
        {children}
      </div>
    </div>
  );
}

export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
