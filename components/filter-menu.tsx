"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/cn";
import type { Brand } from "@/lib/types";

/** A chip that opens its choices: a popover on desktop, a bottom sheet on phones. */
export function FilterMenu({
  label,
  summary,
  onClear,
  children,
  align = "left",
  width = "20rem",
  total,
}: {
  label: string;
  /** What is chosen, shown in place of the label. */
  summary?: string | null;
  onClear?: () => void;
  children: ReactNode | ((close: () => void) => ReactNode);
  align?: "left" | "right";
  width?: string;
  /** Models left with the current choices, shown on the button that closes the menu. */
  total?: number;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const button = trigger.current;
    // A menu near the bottom of the window would be cut off, so bring it into view.
    const panel = root.current?.querySelector<HTMLElement>("[role=dialog]");
    if (panel && button && window.innerWidth >= 768) {
      const hidden = panel.getBoundingClientRect().bottom + 16 - window.innerHeight;
      const room = button.getBoundingClientRect().top - 80;
      if (hidden > 0 && room > 0) window.scrollBy({ top: Math.min(hidden, room), behavior: "smooth" });
    }
    const onDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
      // Focus was inside the menu that just closed, so hand it back to the chip.
      if (document.activeElement === document.body) button?.focus({ preventScroll: true });
    };
  }, [open]);

  return (
    <div ref={root} className="relative shrink-0">
      <button ref={trigger} type="button" className="chip" data-on={Boolean(summary)} aria-expanded={open} aria-controls={id} onClick={() => setOpen((value) => !value)}>
        <span className="max-w-44 truncate">{summary ?? label}</span>
        <Icon name="down" size={14} />
      </button>
      {open ? (
        <>
          <div className="fixed inset-0 z-[60] bg-[#100d33]/50 md:hidden" onClick={() => setOpen(false)} />
          <div
            id={id}
            role="dialog"
            aria-label={label}
            style={{ "--menu-w": width } as React.CSSProperties}
            className={cn(
              "pop z-[61] flex flex-col overflow-hidden",
              "max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:max-h-[75dvh] max-md:rounded-b-none max-md:pb-[env(safe-area-inset-bottom)]",
              "md:absolute md:top-[calc(100%+0.5rem)] md:max-h-[26rem] md:w-[var(--menu-w)]",
              align === "right" ? "md:right-0" : "md:left-0",
            )}
          >
            <div className="flex items-center justify-between pt-3 pr-3 pb-1 pl-5">
              <h2 className="font-medium">{label}</h2>
              <div className="flex items-center gap-1">
                {summary && onClear ? (
                  <button type="button" onClick={onClear} className="h-8 rounded px-2 text-[0.8125rem] font-medium text-link hover:bg-container">
                    Clear
                  </button>
                ) : null}
                <button type="button" onClick={close} aria-label="Close" className="icon-btn size-8!">
                  <Icon name="close" size={14} />
                </button>
              </div>
            </div>
            {typeof children === "function" ? children(close) : children}
            {total === undefined ? null : (
              <div className="shrink-0 border-t border-hairline p-3">
                <button type="button" onClick={close} className="btn btn-primary w-full">
                  Show {total.toLocaleString("en-US")} {total === 1 ? "model" : "models"}
                </button>
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}

export type Option = { id: string; label: string; count?: number; brand?: Brand };

/** Choices with check marks. Long lists get their own search field. */
export function OptionList({ options, selected, onToggle, single = false }: { options: Option[]; selected: ReadonlySet<string>; onToggle: (id: string) => void; single?: boolean }) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const shown = useMemo(() => (needle ? options.filter((option) => option.label.toLowerCase().includes(needle)) : options), [needle, options]);
  return (
    <>
      {options.length > 12 ? (
        <div className="px-4 pt-1 pb-2">
          <label className="field">
            <Icon name="search" size={15} className="text-muted" />
            <span className="sr-only">Search this list</span>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${options.length}`} autoComplete="off" spellCheck={false} />
          </label>
        </div>
      ) : null}
      <ul className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {shown.length === 0 ? <li className="px-3 py-6 text-center text-muted">No matches.</li> : null}
        {shown.map((option) => {
          const on = selected.has(option.id);
          return (
            <li key={option.id}>
              <button
                type="button"
                role={single ? "radio" : "checkbox"}
                aria-checked={on}
                disabled={!on && option.count === 0}
                onClick={() => onToggle(option.id)}
                className="flex min-h-9 disabled:opacity-40 disabled:hover:bg-transparent w-full items-center gap-3 rounded px-3 py-1.5 text-left hover:bg-container"
              >
                <span className={cn("inline-flex size-[1.125rem] shrink-0 items-center justify-center border-[1.5px]", single ? "rounded-full" : "rounded-[2px]", on ? "border-primary bg-primary text-on-primary" : "border-faint")}>
                  {on ? <Icon name="check" size={12} strokeWidth={2.2} /> : null}
                </span>
                {option.brand ? <BrandLogo brand={option.brand} size="sm" /> : null}
                <span className="min-w-0 flex-1 truncate">{option.label}</span>
                {option.count === undefined ? null : <span className="num text-[0.8125rem] text-muted">{option.count.toLocaleString("en-US")}</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export function SearchField({ value, onChange, placeholder, label, className }: { value: string; onChange: (value: string) => void; placeholder: string; label: string; className?: string }) {
  return (
    <label className={cn("field", className)}>
      <Icon name="search" size={15} className="text-muted" />
      <span className="sr-only">{label}</span>
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} autoComplete="off" spellCheck={false} />
      {value ? (
        <button type="button" onClick={() => onChange("")} aria-label="Clear" className="-mr-1 inline-flex size-6 items-center justify-center rounded-full text-muted hover:text-ink">
          <Icon name="close" size={13} />
        </button>
      ) : null}
    </label>
  );
}
