"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BrandLogo } from "@/components/brand-logo";
import { SearchIcon } from "@/components/icons";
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
      if (event.key === "/" && !open && !(event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLSelectElement)) {
        event.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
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
        s: score(name),
      }))
      .filter((entry) => entry.s > 0);
    const providers: (Entry & { s: number })[] = index.providers
      .map(([id, name, logo, count]) => ({
        kind: "Provider" as const,
        href: `/providers/${id}/`,
        title: name,
        sub: `${count} models`,
        logo: { id, name, logo },
        s: score(name),
      }))
      .filter((entry) => entry.s > 0);
    const models: (Entry & { s: number })[] = index.models
      .map(([id, name, lab]) => {
        const brand = labName.get(lab) ?? { id: lab, name: lab, logo: false };
        return {
          kind: "Model" as const,
          href: `/models/${id}/`,
          title: name,
          sub: `${brand.name} · ${id}`,
          logo: brand,
          s: Math.max(score(name), score(id) - 1, score(brand.name) - 2),
        };
      })
      .filter((entry) => entry.s > 0);
    const byScore = (a: { s: number }, b: { s: number }) => b.s - a.s;
    return [
      ...models.sort(byScore).slice(0, needle ? 12 : 8),
      ...labs.sort(byScore).slice(0, needle ? 4 : 3),
      ...providers.sort(byScore).slice(0, needle ? 4 : 3),
    ];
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
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="field w-[min(18rem,52vw)] cursor-pointer text-left text-[0.82rem] text-muted hover:border-[#d6d3d1]"
      >
        <SearchIcon size={15} />
        <span className="min-w-0 flex-1 truncate">Search models, labs, providers</span>
        <span className="kbd hidden sm:inline-flex">⌘K</span>
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-[100] flex items-start justify-center bg-ink/20 px-4 pt-[12vh] backdrop-blur-[2px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Search"
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_30px_80px_-20px_rgba(12,10,9,0.35)]"
          >
            <div className="flex items-center gap-3 border-b border-line px-4">
              <SearchIcon size={17} className="text-muted" />
              <input
                ref={input}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActive(0);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Escape") setOpen(false);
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
                placeholder="Search 1,000+ models, labs, and providers"
                aria-label="Search"
                className="h-14 min-w-0 flex-1 bg-transparent text-[0.95rem] outline-none placeholder:text-faint"
              />
              <span className="kbd">Esc</span>
            </div>
            <ul ref={list} className="max-h-[min(60vh,28rem)] overflow-y-auto p-2" role="listbox">
              {!index ? (
                <li className="px-3 py-6 text-center text-[0.84rem] text-muted">Loading the catalog…</li>
              ) : results.length === 0 ? (
                <li className="px-3 py-6 text-center text-[0.84rem] text-muted">No matches.</li>
              ) : (
                results.map((entry, position) => (
                  <li key={`${entry.kind}-${entry.href}`} role="option" aria-selected={position === active}>
                    <button
                      type="button"
                      data-index={position}
                      onMouseEnter={() => {
                        setActive(position);
                        router.prefetch(entry.href);
                      }}
                      onClick={() => go(entry)}
                      className={cn(
                        "flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left",
                        position === active ? "bg-sunken" : "",
                      )}
                    >
                      <BrandLogo brand={entry.logo} size="md" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[0.88rem] font-medium">{entry.title}</span>
                        <span className="block truncate text-[0.74rem] text-muted">{entry.sub}</span>
                      </span>
                      <span className="text-[0.7rem] text-faint">{entry.kind}</span>
                    </button>
                  </li>
                ))
              )}
            </ul>
          </div>
        </div>
      ) : null}
    </>
  );
}
