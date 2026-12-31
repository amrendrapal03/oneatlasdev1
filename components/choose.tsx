"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/cn";

/*
 * A dropdown that always opens below its button. The system one covers the text being edited, and
 * on some computers it opens upwards, so two next to each other never line up.
 */

export type Choice = { value: string; label: string };

export function Choose({ label, value, options, onChange, look = "plain", align = "left" }: { label: string; value: string; options: readonly Choice[]; onChange: (value: string) => void; look?: "ask" | "band" | "plain"; align?: "left" | "right" }) {
  const id = useId();
  const root = useRef<HTMLSpanElement>(null);
  const list = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const chosen = Math.max(0, options.findIndex((option) => option.value === value));

  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  useEffect(() => {
    if (open) list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  function show() {
    setActive(chosen);
    setOpen(true);
  }

  function pick(index: number) {
    const option = options[index];
    if (option) onChange(option.value);
    setOpen(false);
  }

  function onKey(event: KeyboardEvent) {
    const { key } = event;
    if (key === "Escape" || key === "Tab") return setOpen(false);
    if (!["ArrowDown", "ArrowUp", "Home", "End", "Enter", " "].includes(key)) return;
    event.preventDefault();
    if (!open) return show();
    if (key === "Enter" || key === " ") return pick(active);
    setActive(key === "Home" ? 0 : key === "End" ? options.length - 1 : Math.min(options.length - 1, Math.max(0, active + (key === "ArrowDown" ? 1 : -1))));
  }

  return (
    <span ref={root} className="choose" data-look={look}>
      <button type="button" role="combobox" aria-label={label} aria-haspopup="listbox" aria-expanded={open} aria-controls={`${id}-list`} aria-activedescendant={open ? `${id}-${active}` : undefined} data-value={value} className="choose-button" onClick={() => (open ? setOpen(false) : show())} onKeyDown={onKey}>
        {options[chosen]?.label}
        <Icon name="down" className={cn("choose-caret", open && "rotate-180")} />
      </button>
      {open ? (
        <span ref={list} id={`${id}-list`} role="listbox" aria-label={label} className={cn("choose-list", align === "right" ? "right-0" : "left-0")}>
          {options.map((option, index) => (
            <span
              key={option.value}
              id={`${id}-${index}`}
              role="option"
              aria-selected={index === chosen}
              data-index={index}
              data-value={option.value}
              data-active={index === active}
              className="choose-option"
              onPointerMove={() => setActive(index)}
              onClick={() => pick(index)}
            >
              <span>{option.label}</span>
            </span>
          ))}
        </span>
      ) : null}
    </span>
  );
}
