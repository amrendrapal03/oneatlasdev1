"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

export type ChangelogEntry = {
  id: string;
  date: string;
  type: "added" | "price_change" | "context_change" | "deprecated";
  modelId: string;
  modelName: string;
  lab: string;
  summary: string;
  before: string | null;
  after: string | null;
};

const TYPE_LABELS: Record<ChangelogEntry["type"], string> = {
  added: "New Release",
  price_change: "Price Change",
  context_change: "Context Update",
  deprecated: "Deprecated",
};

const TYPE_BADGES: Record<ChangelogEntry["type"], string> = {
  added: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
  price_change: "border-sky-500/30 bg-sky-500/10 text-sky-400",
  context_change: "border-amber-500/30 bg-amber-500/10 text-amber-400",
  deprecated: "border-rose-500/30 bg-rose-500/10 text-rose-400",
};

export function ChangelogView({ entries }: { entries: ChangelogEntry[] }) {
  const [filter, setFilter] = useState<"all" | ChangelogEntry["type"]>("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((e) => {
      if (filter !== "all" && e.type !== filter) return false;
      if (!q) return true;
      return (
        e.modelName.toLowerCase().includes(q) ||
        e.modelId.toLowerCase().includes(q) ||
        e.lab.toLowerCase().includes(q) ||
        e.summary.toLowerCase().includes(q)
      );
    });
  }, [entries, filter, query]);

  const counts = useMemo(() => {
    const c = { all: entries.length, added: 0, price_change: 0, context_change: 0, deprecated: 0 };
    for (const e of entries) c[e.type]++;
    return c;
  }, [entries]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ["all", "All"],
              ["added", "New Releases"],
              ["price_change", "Price Changes"],
              ["context_change", "Context Updates"],
              ["deprecated", "Deprecated"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === key
                  ? "border-ink bg-ink text-canvas"
                  : "border-line bg-surface text-muted hover:text-ink"
              }`}
            >
              {label} <span className="ml-1 opacity-70">{counts[key]}</span>
            </button>
          ))}
        </div>

        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter changelog by model or lab…"
          className="w-full sm:w-64 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm text-ink placeholder:text-muted focus:border-ink focus:outline-none"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="surface p-8 text-center text-sm text-muted">No matching changelog entries.</div>
      ) : (
        <div className="divide-y divide-line surface overflow-hidden">
          {filtered.map((entry) => (
            <div key={entry.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4">
              <div className="flex items-start gap-3 min-w-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/logos/${entry.lab}.svg`}
                  alt=""
                  className="mt-0.5 h-6 w-6 shrink-0 rounded bg-sunken p-0.5"
                />
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/models/${entry.modelId}`}
                      className="font-medium text-ink hover:underline truncate"
                    >
                      {entry.modelName}
                    </Link>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${TYPE_BADGES[entry.type]}`}
                    >
                      {TYPE_LABELS[entry.type]}
                    </span>
                    <span className="mono text-xs text-muted">{entry.modelId}</span>
                  </div>
                  <p className="text-sm text-muted">{entry.summary}</p>
                </div>
              </div>

              <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0 text-xs">
                <time className="mono text-muted">{entry.date}</time>
                {(entry.before || entry.after) && (
                  <span className="mono text-ink">
                    {entry.before ? `${entry.before} → ` : ""}
                    {entry.after}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
