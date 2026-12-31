"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BrandLogo } from "@/components/brand-logo";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/cn";

type Entry = { kind: "Model" | "Lab" | "Provider"; href: string; title: string; sub: string; logo: { id: string; name: string; logo: boolean } };

type Index = {
  models: [id: string, name: string, lab: string][];
  labs: [id: string, name: string, logo: boolean, count: number][];
  providers: [id: string, name: string, logo: boolean, count: number][];
};

let cache: Promise<Index> | null = null;

function loadIndex() {
  cache ??= fetch("/search.json").then((res) => res.json() as Promise<Index>);
  return cache;
}

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState<Index | null>(null);
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
      if (event.key === "Escape") setOpen(false);
      if (event.key === "/" && !open && !(event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLSelectElement)) {
        event.preventDefault();
        setOpen(true);
      }
    };
    const onAsk = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("oneatlas:search", onAsk);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("oneatlas:search", onAsk);
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      // Warm up index during browser idle so search is instant when user opens it
      const timer = setTimeout(() => {
        loadIndex().then(setIndex);
      }, 1500);
      return () => clearTimeout(timer);
    }
    loadIndex().then(setIndex);
    const id = requestAnimationFrame(() => input.current?.focus());
    return () => cancelAnimationFrame(id);
  }, [open]);

  const results = useMemo<Entry[]>(() => {
    if (!index) return [];
    const labName = new Map(index.labs.map(([id, name, logo]) => [id, { id, name, logo }]));
    const needle = query.trim().toLowerCase();
    const score = (text: string) => {
      const value = text.toLowerCase();
      if (!needle) return 1;
      if (value === needle) return 4;
      if (value.startsWith(needle)) return 3;
      if (value.includes(` ${needle}`)) return 2;
      return value.includes(needle) ? 1 : 0;
    };
    const labs: (Entry & { s: number })[] = index.labs
      .map(([id, name, logo, count]) => ({
        kind: "Lab" as const,
        href: `/labs/${id}/`,
        title: name,
        sub: `${count} models`,
        logo: { id, name, logo },
        s: needle ? score(name) : count,
      }))
      .filter((entry) => entry.s > 0);
    const providers: (Entry & { s: number })[] = index.providers
      .map(([id, name, logo, count]) => ({
        kind: "Provider" as const,
        href: `/providers/${id}/`,
        title: name,
        sub: `${count} models`,
        logo: { id, name, logo },
        s: needle ? score(name) : count,
      }))
      .filter((entry) => entry.s > 0);
    const models: (Entry & { s: number })[] = index.models
      .map(([id, name, lab]) => {
        const brand = labName.get(lab) ?? { id: lab, name: lab, logo: false };
        return {
          kind: "Model" as const,
          href: `/models/${id}/`,
          title: name,
          sub: `${brand.name}, ${id}`,
          logo: brand,
          s: Math.max(score(name), score(id) - 1, score(brand.name) - 2),
        };
      })
      .filter((entry) => entry.s > 0);
    const byScore = (a: { s: number }, b: { s: number }) => b.s - a.s;
    const groups = [
      models.sort(byScore).slice(0, needle ? 12 : 8),
      labs.sort(byScore).slice(0, needle ? 4 : 3),
      providers.sort(byScore).slice(0, needle ? 4 : 3),
    ];
    // Typing a lab or provider name in full puts it first.
    if (needle) groups.sort((a, b) => (b[0]?.s ?? 0) - (a[0]?.s ?? 0));
    return groups.flat();
  }, [index, query]);

  useEffect(() => {
    list.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
    if (results[active]) {
      router.prefetch(results[active].href);
    }
  }, [active, results, router]);

  function go(entry: Entry | undefined) {
    if (!entry) return;
    setOpen(false);
    setQuery("");
    router.push(entry.href);
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Search" className={"icon-btn band-icon lg:hidden"}>
        <Icon name="search" size={19} />
      </button>
      <button type="button" onClick={() => setOpen(true)} className={"band-search max-lg:hidden"}>
        <Icon name="search" size={15} />
        <span className="min-w-0 flex-1 truncate">Search</span>
        <span className="kbd max-xl:hidden">⌘K</span>
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-[100] flex items-start justify-center bg-[#100d33]/50 md:px-4 md:pt-[10vh]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div role="dialog" aria-modal="true" aria-label="Search" className="pop text-ink flex w-full max-w-2xl flex-col overflow-hidden max-md:h-full max-md:rounded-none md:max-h-[min(76vh,38rem)]">
            <div className="flex shrink-0 items-center gap-3 border-b border-hairline px-5">
              <Icon name="search" size={19} className="text-link" />
              <input
                ref={input}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActive(0);
                }}
                onKeyDown={(event) => {
                  if (event.key === "ArrowDown") {
                    event.preventDefault();
                    setActive((value) => Math.min(results.length - 1, value + 1));
                  }
                  if (event.key === "ArrowUp") {
                    event.preventDefault();
                    setActive((value) => Math.max(0, value - 1));
                  }
                  if (event.key === "Enter") go(results[active]);
                }}
                role="combobox"
                aria-expanded="true"
                aria-controls="search-results"
                aria-activedescendant={results[active] ? `search-${active}` : undefined}
                autoComplete="off"
                spellCheck={false}
                placeholder="Search models, labs, and providers"
                aria-label="Search models, labs, and providers"
                className="h-15 min-w-0 flex-1 bg-transparent text-[1.0625rem] outline-none placeholder:text-muted"
              />
              <button type="button" onClick={() => setOpen(false)} aria-label="Close search" className="icon-btn -mr-2">
                <Icon name="close" />
              </button>
            </div>
            <ul ref={list} id="search-results" className="min-h-0 flex-1 overflow-y-auto p-2" role="listbox" aria-label="Results">
              {!index ? (
                <li className="px-3 py-10 text-center text-muted">Loading the catalog…</li>
              ) : results.length === 0 ? (
                <li className="px-3 py-10 text-center text-muted">Nothing matches “{query.trim()}”. Try a model, lab, or provider name.</li>
              ) : (
                results.map((entry, position) => {
                  const heading = entry.kind !== results[position - 1]?.kind ? `${entry.kind}s` : null;
                  return (
                    <li key={`${entry.kind}-${entry.href}`} role="presentation">
                      {heading ? <p className="px-3 pt-3 pb-1.5 text-[0.8125rem] font-medium text-muted">{heading}</p> : null}
                      <button
                        type="button"
                        id={`search-${position}`}
                        role="option"
                        aria-selected={position === active}
                        tabIndex={-1}
                        data-index={position}
                        onMouseMove={() => {
                          if (active !== position) setActive(position);
                        }}
                        onClick={() => go(entry)}
                        className={cn("flex w-full items-center gap-3 rounded-sm px-3 py-2 text-left", position === active && "bg-container")}
                      >
                        <BrandLogo brand={entry.logo} size="md" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium text-ink">{entry.title}</span>
                          <span className="block truncate text-[0.8125rem] text-muted">{entry.sub}</span>
                        </span>
                        {position === active ? <span className="kbd max-md:hidden">Enter</span> : null}
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          </div>
        </div>
      ) : null}
    </>
  );
}
