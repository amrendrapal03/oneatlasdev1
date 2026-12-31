import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";

export type Crumb = { href?: string; label: string };

export function Crumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-[0.78rem] text-muted">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((item, index) => (
          <li key={`${item.label}-${index}`} className="flex items-center gap-1.5">
            {index > 0 ? <span className="text-faint">/</span> : null}
            {item.href ? (
              <Link href={item.href} prefetch={true} className="hover:text-ink">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-ink-2">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PageIntro({
  title,
  description,
  stats,
  aside,
  crumbs,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  stats?: { label: string; value: string }[];
  aside?: ReactNode;
  crumbs?: Crumb[];
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-2 md:flex-row md:items-end md:justify-between md:gap-6", className)}>
      <div className="min-w-0">
        {crumbs ? <Crumbs items={crumbs} /> : null}
        <h1 className={cn("text-[1.35rem] leading-tight font-semibold tracking-[-0.03em]", crumbs && "mt-1.5")}>{title}</h1>
        {description ? <p className="mt-1 max-w-3xl text-[0.84rem] leading-relaxed text-muted">{description}</p> : null}
      </div>
      {stats || aside ? (
        <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1">
          {stats ? (
            <dl className="mono flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.74rem] text-muted">
              {stats.map((stat, index) => (
                <div key={stat.label} className="flex items-center gap-1">
                  {index > 0 ? <span aria-hidden="true" className="pr-2 text-faint">/</span> : null}
                  <dd className="font-medium text-ink">{stat.value}</dd>
                  <dt>{stat.label.toLowerCase()}</dt>
                </div>
              ))}
            </dl>
          ) : null}
          {aside}
        </div>
      ) : null}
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
