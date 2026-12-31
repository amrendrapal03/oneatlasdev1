"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

export type CompareModel = {
  id: string;
  name: string;
  lab: string;
  family: string | null;
  type: string;
  status: string;
  open_weights: boolean;
  reasoning: boolean;
  tool_call: boolean;
  structured_output: boolean | null;
  modalities: { input: string[]; output: string[] };
  limit: { context: number | null; input: number | null; output: number | null };
  cost: { input: number | null; output: number | null; cacheRead?: number | null };
  benchmarks: { intelligence: number | null; coding: number | null; agentic: number | null; arena_elo: number | null };
  providers: string[];
  offering_count: number;
  release_date: string | null;
};

function pickDefaults(list: CompareModel[]) {
  const defaults = list
    .filter((m) => m.benchmarks?.intelligence !== null)
    .slice(0, 3)
    .map((m) => m.id);
  return defaults.length ? defaults : list.slice(0, 3).map((m) => m.id);
}

function fmtTokens(n: number | null | undefined) {
  if (!n) return "—";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 2)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return String(n);
}

function fmtPrice(n: number | null | undefined) {
  if (n === null || n === undefined) return "—";
  if (n === 0) return "Free";
  return `$${n < 0.01 ? n.toFixed(4) : n.toFixed(2)}`;
}

export function CompareView({ initialModels = [] }: { initialModels?: CompareModel[] }) {
  const [models, setModels] = useState<CompareModel[]>(initialModels);
  const [selectedIds, setSelectedIds] = useState<string[]>(() => pickDefaults(initialModels));
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(initialModels.length === 0);
  const [error, setError] = useState<string | null>(null);

  const loadCatalog = () => {
    setError(null);
    if (models.length === 0) setLoading(true);
    const params = new URLSearchParams(window.location.search);
    const fromUrl = (params.get("m") || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 4);

    fetch("/v1/models.json")
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((json) => {
        const list: CompareModel[] = json.data || [];
        setModels(list);
        if (fromUrl.length > 0) {
          setSelectedIds(fromUrl);
        } else if (selectedIds.length === 0) {
          setSelectedIds(pickDefaults(list));
        }
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load catalog");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCatalog();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedIds.length) return;
    const url = new URL(window.location.href);
    url.searchParams.set("m", selectedIds.join(","));
    window.history.replaceState({}, "", url.toString());
  }, [selectedIds]);

  const byId = useMemo(() => new Map(models.map((m) => [m.id, m])), [models]);
  const selected = useMemo(
    () => selectedIds.map((id) => byId.get(id)).filter((m): m is CompareModel => Boolean(m)),
    [selectedIds, byId]
  );

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return models
      .filter(
        (m) =>
          !selectedIds.includes(m.id) &&
          (m.id.toLowerCase().includes(q) || m.name.toLowerCase().includes(q) || m.lab.toLowerCase().includes(q))
      )
      .slice(0, 8);
  }, [models, query, selectedIds]);

  const addModel = (id: string) => {
    if (selectedIds.length >= 4 || selectedIds.includes(id)) return;
    setSelectedIds([...selectedIds, id]);
    setQuery("");
  };

  const removeModel = (id: string) => {
    setSelectedIds(selectedIds.filter((x) => x !== id));
  };

  if (loading && models.length === 0) {
    return <div className="surface p-8 text-sm text-muted">Loading {`models.json`} for comparison…</div>;
  }

  if (error && models.length === 0) {
    return (
      <div className="surface p-8 space-y-3 text-sm">
        <p className="text-red-400">Could not load model catalog ({error}).</p>
        <button
          type="button"
          onClick={loadCatalog}
          className="rounded-lg border border-line bg-sunken px-3 py-1.5 text-xs font-medium text-ink hover:border-line-strong"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="surface p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {selected.map((m) => (
            <span
              key={m.id}
              className="inline-flex items-center gap-2 rounded-lg border border-line bg-sunken px-3 py-1.5 text-sm text-ink"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/logos/${m.lab}.svg`} alt="" className="h-4 w-4 rounded" />
              <span className="font-medium">{m.name}</span>
              <button
                type="button"
                onClick={() => removeModel(m.id)}
                className="text-muted hover:text-ink"
                aria-label={`Remove ${m.name}`}
              >
                ×
              </button>
            </span>
          ))}
          {selectedIds.length < 4 && (
            <div className="relative w-full min-w-0 sm:min-w-[240px] sm:flex-1">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Add model to compare (up to 4)…"
                className="w-full rounded-lg border border-line bg-surface px-3 py-1.5 text-sm text-ink placeholder:text-muted focus:border-ink focus:outline-none"
              />
              {suggestions.length > 0 && (
                <ul className="absolute left-0 right-0 top-full z-20 mt-1 max-h-64 overflow-auto rounded-lg border border-line bg-surface shadow-lg">
                  {suggestions.map((m) => (
                    <li key={m.id}>
                      <button
                        type="button"
                        onClick={() => addModel(m.id)}
                        className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-sunken"
                      >
                        <span className="font-medium text-ink">{m.name}</span>
                        <span className="mono text-xs text-muted">{m.id}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>

      {selected.length > 0 && (
        <div className="surface overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line">
                <th className="w-44 px-4 py-3 text-xs uppercase tracking-wider text-muted">Metric</th>
                {selected.map((m) => (
                  <th key={m.id} className="min-w-[180px] px-4 py-3">
                    <Link href={`/models/${m.id}/`} className="flex items-center gap-2 font-semibold text-ink hover:underline">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/logos/${m.lab}.svg`} alt="" className="h-5 w-5 rounded" />
                      <span>{m.name}</span>
                    </Link>
                    <div className="mono text-xs font-normal text-muted">{m.id}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              <tr>
                <td className="px-4 py-2.5 text-muted">Input / 1M</td>
                {selected.map((m) => <td key={m.id} className="px-4 py-2.5 mono text-ink">{fmtPrice(m.cost?.input)}</td>)}
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-muted">Output / 1M</td>
                {selected.map((m) => <td key={m.id} className="px-4 py-2.5 mono text-ink">{fmtPrice(m.cost?.output)}</td>)}
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-muted">Context Window</td>
                {selected.map((m) => <td key={m.id} className="px-4 py-2.5 mono text-ink">{fmtTokens(m.limit?.context)}</td>)}
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-muted">Max Output</td>
                {selected.map((m) => <td key={m.id} className="px-4 py-2.5 mono text-ink">{fmtTokens(m.limit?.output)}</td>)}
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-muted">Intelligence</td>
                {selected.map((m) => <td key={m.id} className="px-4 py-2.5 mono text-ink">{m.benchmarks?.intelligence ?? "—"}</td>)}
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-muted">Coding / Agentic</td>
                {selected.map((m) => <td key={m.id} className="px-4 py-2.5 mono text-ink">{m.benchmarks?.coding ?? "—"}</td>)}
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-muted">Arena ELO</td>
                {selected.map((m) => <td key={m.id} className="px-4 py-2.5 mono text-ink">{m.benchmarks?.arena_elo ?? "—"}</td>)}
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-muted">Modalities (In → Out)</td>
                {selected.map((m) => (
                  <td key={m.id} className="px-4 py-2.5 text-ink">
                    {(m.modalities?.input || []).join(", ")} → {(m.modalities?.output || []).join(", ")}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-muted">Reasoning / Tools / JSON</td>
                {selected.map((m) => (
                  <td key={m.id} className="px-4 py-2.5 text-ink">
                    {m.reasoning ? "✓" : "—"} / {m.tool_call ? "✓" : "—"} / {m.structured_output ? "✓" : "—"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-muted">Weights</td>
                {selected.map((m) => <td key={m.id} className="px-4 py-2.5 text-ink">{m.open_weights ? "Open" : "Closed"}</td>)}
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-muted">Providers</td>
                {selected.map((m) => <td key={m.id} className="px-4 py-2.5 mono text-ink">{m.offering_count || m.providers?.length || 0}</td>)}
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-muted">Released</td>
                {selected.map((m) => <td key={m.id} className="px-4 py-2.5 mono text-ink">{m.release_date || "—"}</td>)}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
