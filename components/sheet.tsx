"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { CheckIcon, DashIcon, ModalityIcon, SortIcon } from "@/components/icons";
import { cn } from "@/lib/cn";
import { MODALITY_LABEL } from "@/lib/format";

export const ROW_H = 44;

/** Renders only the rows in view; spacer rows keep the scrollbar honest. */
export function useRowWindow(count: number, resetKey: unknown = null) {
  const ref = useRef<HTMLDivElement>(null);
  const [range, setRange] = useState({ start: 0, end: 40 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.scrollTop = 0;
  }, [resetKey]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    const measure = () => {
      const head = el.querySelector("thead")?.offsetHeight ?? 0;
      const y = Math.max(0, el.scrollTop - head);
      const start = Math.max(0, Math.floor(y / ROW_H) - 10);
      const end = Math.min(count, Math.ceil((y + el.clientHeight) / ROW_H) + 14);
      setRange((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
    };
    measure();
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    const observer = new ResizeObserver(onScroll);
    observer.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("scroll", onScroll);
      observer.disconnect();
    };
  }, [count]);

  return { ref, ...range };
}

export function Pad({ rows, cols }: { rows: number; cols: number }) {
  if (rows <= 0) return null;
  return (
    <tr aria-hidden="true">
      <td colSpan={cols} style={{ height: rows * ROW_H, padding: 0, border: 0, background: "transparent" }} />
    </tr>
  );
}

export function Sheet({
  label,
  width,
  scrollRef,
  children,
  className,
}: {
  label: string;
  width: number;
  scrollRef: React.RefObject<HTMLDivElement | null>;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div ref={scrollRef} className={cn("sheet", className)} tabIndex={0} aria-label={label}>
      <table style={{ width: "100%", minWidth: width }}>
        <caption className="sr-only">{label}</caption>
        {children}
      </table>
    </div>
  );
}

export function HeadCell({
  label,
  hint,
  align = "left",
  pin = false,
  sort,
  onSort,
}: {
  label: string;
  hint?: string;
  align?: "left" | "right" | "center";
  pin?: boolean;
  sort?: "asc" | "desc" | null;
  onSort?: () => void;
}) {
  const content = (
    <span className={cn("inline-flex items-center gap-1", align === "right" && "flex-row-reverse")}>
      {label}
      {onSort ? <SortIcon dir={sort ?? null} className={sort ? "text-ink" : "text-faint"} /> : null}
    </span>
  );
  return (
    <th
      data-head=""
      data-pin={pin ? "" : undefined}
      scope="col"
      title={hint}
      aria-sort={sort === "asc" ? "ascending" : sort === "desc" ? "descending" : undefined}
      className={cn(align === "right" && "text-right!", align === "center" && "text-center!")}
    >
      {onSort ? (
        <button
          type="button"
          onClick={onSort}
          className={cn("cursor-pointer font-medium hover:text-ink", sort ? "text-ink" : "")}
        >
          {content}
        </button>
      ) : (
        content
      )}
    </th>
  );
}

export function Flag({ value }: { value: boolean | null }) {
  if (value === null) {
    return (
      <span className="text-[0.72rem] text-faint" aria-label="Unknown">
        ?
      </span>
    );
  }
  return (
    <span role="img" aria-label={value ? "Yes" : "No"} className="inline-flex align-middle">
      {value ? <CheckIcon size={15} className="text-ink" /> : <DashIcon size={15} className="text-faint" />}
    </span>
  );
}

export function Modalities({ list }: { list: readonly string[] }) {
  if (list.length === 0) return <span className="text-faint">—</span>;
  return (
    <span className="inline-flex items-center gap-1.5 text-ink-2" aria-label={list.map((item) => MODALITY_LABEL[item] ?? item).join(", ")}>
      {list.map((kind) => (
        <span key={kind} title={MODALITY_LABEL[kind] ?? kind}>
          <ModalityIcon kind={kind} />
        </span>
      ))}
    </span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-full min-h-48 items-center justify-center rounded-xl border border-dashed border-line bg-surface px-6 text-center text-[0.88rem] text-muted">
      {children}
    </div>
  );
}
