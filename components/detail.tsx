import type { ReactNode } from "react";

/* Building blocks for the model and provider pages. No hooks, so they work on either side. */

export function Section({ id, title, note, children, className }: { id?: string; title: string; note?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section id={id} aria-labelledby={id ? `${id}-title` : undefined} className={className}>
      <header className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id={id ? `${id}-title` : undefined} className="heading">
          {title}
        </h2>
        {note ? <p className="text-[0.875rem] text-muted">{note}</p> : null}
      </header>
      {children}
    </section>
  );
}

export function SpecList({ items }: { items: { label: string; value: ReactNode; hint?: string }[] }) {
  return (
    <dl className="divide-y divide-hairline">
      {items.map((item) => (
        <div key={item.label} className="flex items-baseline justify-between gap-4 py-1.5" title={item.hint}>
          <dt className="shrink-0 text-muted">{item.label}</dt>
          <dd className="num min-w-0 text-right break-words">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export type CapabilityItem = { label: string; value: boolean | null; detail?: string };

/** Supported first, then not supported, then unknown. */
export function CapabilityGrid({ items }: { items: CapabilityItem[] }) {
  const order = (value: boolean | null) => (value === true ? 0 : value === false ? 1 : 2);
  return (
    <dl className="grid gap-x-10 sm:grid-cols-2 xl:grid-cols-3">
      {[...items]
        .sort((a, b) => order(a.value) - order(b.value))
        .map((item) => (
          <div key={item.label} className="flex items-baseline justify-between gap-4 border-b border-hairline py-1.5">
            <dt className={item.value ? undefined : "text-muted"}>
              {item.label}
              {item.detail ? <span className="block text-[0.8125rem] text-muted">{item.detail}</span> : null}
            </dt>
            <dd className={item.value ? "font-semibold" : "text-muted"}>{item.value === null ? "Unknown" : item.value ? "Yes" : "No"}</dd>
          </div>
        ))}
    </dl>
  );
}
