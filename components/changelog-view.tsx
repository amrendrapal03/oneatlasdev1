"use client";

import Link from "@/components/link";
import { useMemo, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { Choose } from "@/components/choose";
import { SearchField } from "@/components/filter-menu";
import { formatDate, modelHref } from "@/lib/format";
import type { Brand } from "@/lib/types";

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

const TYPES: Record<ChangelogEntry["type"], string> = {
  added: "New model",
  price_change: "Price",
  context_change: "Context",
  deprecated: "Deprecated",
};

export function ChangelogView({ entries, labs }: { entries: ChangelogEntry[]; labs: Record<string, Brand> }) {
  const [type, setType] = useState<"all" | ChangelogEntry["type"]>("all");
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const shown = useMemo(
    () => entries.filter((entry) => (type === "all" || entry.type === type) && (!needle || `${entry.modelName} ${entry.modelId} ${entry.lab} ${entry.summary}`.toLowerCase().includes(needle))),
    [entries, needle, type],
  );
  const count = (key: ChangelogEntry["type"]) => entries.filter((entry) => entry.type === key).length;

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pb-1">
        <SearchField value={query} onChange={setQuery} placeholder="Find a model or lab" label="Find a change by model or lab" className="w-full md:w-64" />
        <span className="inline-flex items-center gap-1.5 text-ink-2">
          Show
          <Choose
            label="Kind of change"
            value={type}
            options={[{ value: "all", label: `All changes (${entries.length})` }, ...(Object.keys(TYPES) as ChangelogEntry["type"][]).map((key) => ({ value: key, label: `${TYPES[key]} (${count(key)})` }))]}
            onChange={(next) => setType(next as typeof type)}
          />
        </span>
      </div>
      {shown.length === 0 ? (
        <p className="border-t border-line py-8 text-[0.9375rem] text-ink-2">{entries.length ? "No change matches." : "No changes recorded yet."}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="plain">
            <thead>
              <tr>
                <th>Date</th>
                <th>Model</th>
                <th>Change</th>
                <th className="r">Before</th>
                <th className="r">After</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((entry) => (
                <tr key={entry.id}>
                  <td className="whitespace-nowrap text-ink-2">
                    <time dateTime={entry.date}>{formatDate(entry.date)}</time>
                  </td>
                  <td>
                    <span className="flex items-center gap-2.5 whitespace-nowrap">
                      <BrandLogo brand={labs[entry.lab] ?? { id: entry.lab, name: entry.lab, logo: false }} size="sm" />
                      <Link href={modelHref(entry.modelId)} prefetch={false} className="link" title={entry.modelId}>
                        {entry.modelName}
                      </Link>
                    </span>
                  </td>
                  <td className="min-w-56">
                    {TYPES[entry.type]}
                    <span className="block text-[0.8125rem] text-muted">{entry.summary}</span>
                  </td>
                  <td className="r whitespace-nowrap text-muted">{entry.before ?? "—"}</td>
                  <td className="r whitespace-nowrap">{entry.after ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
