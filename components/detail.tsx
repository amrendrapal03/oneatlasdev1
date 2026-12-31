import type { ReactNode } from "react";
import { CheckIcon, DashIcon } from "@/components/icons";
import { cn } from "@/lib/cn";

export function Section({
  id,
  title,
  note,
  action,
  children,
  className,
}: {
  id?: string;
  title: string;
  note?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} aria-labelledby={id ? `${id}-title` : undefined} className={cn("surface overflow-hidden", className)}>
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-hairline px-4 py-3 md:px-5">
        <h2 id={id ? `${id}-title` : undefined} className="section-title">
          {title}
        </h2>
        {note ? <p className="text-[0.75rem] text-muted">{note}</p> : null}
        {action}
      </header>
      {children}
    </section>
  );
}

export function SpecList({ items }: { items: { label: string; value: ReactNode; hint?: string }[] }) {
  return (
    <dl className="divide-y divide-hairline">
      {items.map((item) => (
        <div key={item.label} className="flex items-baseline justify-between gap-4 px-4 py-2.5 md:px-5" title={item.hint}>
          <dt className="shrink-0 text-[0.8rem] text-muted">{item.label}</dt>
          <dd className="min-w-0 text-right text-[0.84rem] break-words text-ink">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="min-w-0 px-4 py-3.5 md:px-5">
      <p className="text-[0.74rem] text-muted">{label}</p>
      <p className="mono mt-1 truncate text-[1.25rem] font-medium tracking-[-0.03em]">{value}</p>
      {sub ? <p className="mt-0.5 truncate text-[0.72rem] text-muted">{sub}</p> : null}
    </div>
  );
}

export function YesNo({ value, yes = "Yes", no = "No" }: { value: boolean | null; yes?: string; no?: string }) {
  if (value === null) return <span className="text-faint">Unknown</span>;
  return value ? (
    <span className="inline-flex items-center gap-1.5">
      <CheckIcon size={14} />
      {yes}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-muted">
      <DashIcon size={14} />
      {no}
    </span>
  );
}

export function Meter({ value, max, accent = false }: { value: number; max: number; accent?: boolean }) {
  const width = max <= 0 ? 0 : Math.max(2, Math.min(100, (value / max) * 100));
  return (
    <span className="block h-1.5 w-full overflow-hidden rounded-full bg-sunken" aria-hidden="true">
      <span className={cn("block h-full rounded-full", accent ? "bg-accent" : "bg-ink")} style={{ width: `${width}%` }} />
    </span>
  );
}
