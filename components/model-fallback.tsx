"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type FallbackModel = {
  id: string;
  name: string;
  lab: string;
  family: string | null;
  description: string | null;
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
  last_updated: string | null;
  knowledge: string | null;
};

export function ModelFallbackView() {
  const [model, setModel] = useState<FallbackModel | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const rawPath = window.location.pathname.replace(/^\/models\//, "").replace(/\/+$/, "");
    const modelId = decodeURIComponent(rawPath);
    if (!modelId) {
      setNotFound(true);
      return;
    }
    fetch("/v1/directory.json")
      .then((r) => r.json())
      .then((json) => {
        const found = json.models?.[modelId];
        if (found) setModel(found);
        else setNotFound(true);
      })
      .catch(() => setNotFound(true));
  }, []);

  if (notFound) {
    return (
      <div className="wrap py-16 text-center space-y-4">
        <h1 className="text-2xl font-semibold text-ink">Model not found</h1>
        <Link href="/" className="inline-block rounded-lg border border-line px-4 py-2 text-sm text-ink hover:border-ink">
          Back to all models
        </Link>
      </div>
    );
  }

  if (!model) {
    return <div className="wrap py-12 text-sm text-muted">Loading model details…</div>;
  }

  return (
    <div className="wrap py-8 space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/logos/${model.lab}.svg`} alt="" className="h-10 w-10 rounded-lg border border-line bg-surface p-1" />
        <div>
          <h1 className="text-2xl font-semibold text-ink">{model.name}</h1>
          <div className="mono text-sm text-muted">{model.id} · {model.lab}</div>
        </div>
        <div className="ml-auto">
          <Link
            href={`/compare/?m=${encodeURIComponent(model.id)}`}
            className="rounded-lg border border-line px-3 py-1.5 text-sm text-ink hover:border-ink"
          >
            Compare
          </Link>
        </div>
      </div>

      {model.description && <p className="text-sm text-muted max-w-3xl">{model.description}</p>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="surface p-4">
          <div className="text-xs uppercase text-muted">Input / Output per 1M</div>
          <div className="mt-1 mono text-lg font-semibold text-ink">
            {model.cost?.input ?? "—"} / {model.cost?.output ?? "—"}
          </div>
        </div>
        <div className="surface p-4">
          <div className="text-xs uppercase text-muted">Context / Output</div>
          <div className="mt-1 mono text-lg font-semibold text-ink">
            {model.limit?.context?.toLocaleString() ?? "—"} / {model.limit?.output?.toLocaleString() ?? "—"}
          </div>
        </div>
        <div className="surface p-4">
          <div className="text-xs uppercase text-muted">Capabilities</div>
          <div className="mt-1 text-sm text-ink">
            Reasoning: {model.reasoning ? "Yes" : "No"} · Tools: {model.tool_call ? "Yes" : "No"} · {model.open_weights ? "Open Weights" : "Closed"}
          </div>
        </div>
        <div className="surface p-4">
          <div className="text-xs uppercase text-muted">Providers ({model.providers?.length || 0})</div>
          <div className="mt-1 text-sm text-ink truncate">{(model.providers || []).join(", ") || "—"}</div>
        </div>
      </div>
    </div>
  );
}
