const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, If-None-Match",
};

function filterModels(models, qs) {
  let out = models;

  const type = qs.get("type");
  if (type && type !== "all") {
    const allowed = new Set(type.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean));
    out = out.filter((m) => allowed.has(String(m.type || "").toLowerCase()));
  }
  const lab = qs.get("lab");
  if (lab) {
    const l = lab.toLowerCase();
    out = out.filter((m) => String(m.lab || "").toLowerCase() === l);
  }
  const provider = qs.get("provider");
  if (provider) {
    const p = provider.toLowerCase();
    out = out.filter((m) => (m.providers || []).some((x) => String(x).toLowerCase() === p));
  }
  if (qs.get("open_weights") === "true") out = out.filter((m) => m.open_weights === true);
  if (qs.get("reasoning") === "true") out = out.filter((m) => m.reasoning === true);
  if (qs.get("tools") === "true") out = out.filter((m) => m.tool_call === true);
  if (qs.get("structured_output") === "true") out = out.filter((m) => m.structured_output === true);
  if (qs.get("vision") === "true") {
    out = out.filter((m) => (m.modalities?.input || []).includes("image"));
  }
  const minCtx = qs.get("min_context");
  if (minCtx) {
    const n = Number(minCtx);
    if (!Number.isNaN(n)) out = out.filter((m) => (m.limit?.context || 0) >= n);
  }
  const maxPrice = qs.get("max_price");
  if (maxPrice) {
    const n = Number(maxPrice);
    if (!Number.isNaN(n)) {
      out = out.filter((m) => m.cost?.input !== null && m.cost?.input !== undefined && m.cost.input <= n);
    }
  }
  const q = qs.get("q");
  if (q) {
    const needle = q.toLowerCase();
    out = out.filter(
      (m) =>
        String(m.id || "").toLowerCase().includes(needle) ||
        String(m.name || "").toLowerCase().includes(needle) ||
        String(m.description || "").toLowerCase().includes(needle)
    );
  }
  return out;
}

export async function onRequest(context) {
  if (context.request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS });
  }
  const url = new URL(context.request.url);
  const qs = url.searchParams;

  // Fast path: no query filters -> return pre-built static asset directly
  if ([...qs.keys()].length === 0) {
    const assetRes = await context.env.ASSETS.fetch(context.request);
    const headers = new Headers(assetRes.headers);
    headers.set("Content-Type", "application/json; charset=utf-8");
    headers.set("Cache-Control", "public, max-age=300, stale-while-revalidate=86400");
    Object.entries(CORS).forEach(([k, v]) => headers.set(k, v));
    return new Response(assetRes.body, { status: assetRes.status, headers });
  }

  const assetRes = await context.env.ASSETS.fetch(new URL("/api.json", url.origin));
  const payload = await assetRes.json();
  const filtered = filterModels(Object.values(payload.models || {}), qs);

  const modelsMap = {};
  for (const m of filtered) modelsMap[m.id] = m;

  return new Response(
    JSON.stringify({
      version: payload.version,
      generatedAt: payload.generatedAt,
      total_models: filtered.length,
      total_providers: payload.total_providers,
      total_labs: payload.total_labs,
      providers: payload.providers,
      models: modelsMap,
    }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=300, stale-while-revalidate=86400",
        ...CORS,
      },
    }
  );
}
