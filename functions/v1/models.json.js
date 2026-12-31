const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, If-None-Match",
};

export async function onRequest(context) {
  if (context.request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS });
  }
  const url = new URL(context.request.url);
  const qs = url.searchParams;

  if ([...qs.keys()].length === 0) {
    const assetRes = await context.env.ASSETS.fetch(context.request);
    const headers = new Headers(assetRes.headers);
    headers.set("Content-Type", "application/json; charset=utf-8");
    headers.set("Cache-Control", "public, max-age=300, stale-while-revalidate=86400");
    Object.entries(CORS).forEach(([k, v]) => headers.set(k, v));
    return new Response(assetRes.body, { status: assetRes.status, headers });
  }

  const assetRes = await context.env.ASSETS.fetch(new URL("/v1/models.json", url.origin));
  const payload = await assetRes.json();
  let out = payload.data || [];

  const type = qs.get("type");
  if (type && type !== "all") {
    const allowed = new Set(type.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean));
    out = out.filter((m) => allowed.has(String(m.type || "").toLowerCase()));
  }
  if (qs.get("lab")) {
    const l = qs.get("lab").toLowerCase();
    out = out.filter((m) => String(m.lab || "").toLowerCase() === l);
  }
  if (qs.get("provider")) {
    const p = qs.get("provider").toLowerCase();
    out = out.filter((m) => (m.providers || []).some((x) => String(x).toLowerCase() === p));
  }
  if (qs.get("open_weights") === "true") out = out.filter((m) => m.open_weights === true);
  if (qs.get("reasoning") === "true") out = out.filter((m) => m.reasoning === true);
  if (qs.get("tools") === "true") out = out.filter((m) => m.tool_call === true);
  if (qs.get("structured_output") === "true") out = out.filter((m) => m.structured_output === true);
  if (qs.get("vision") === "true") out = out.filter((m) => (m.modalities?.input || []).includes("image"));
  if (qs.get("min_context")) {
    const n = Number(qs.get("min_context"));
    if (!Number.isNaN(n)) out = out.filter((m) => (m.limit?.context || 0) >= n);
  }
  if (qs.get("max_price")) {
    const n = Number(qs.get("max_price"));
    if (!Number.isNaN(n)) out = out.filter((m) => m.cost?.input !== null && m.cost?.input !== undefined && m.cost.input <= n);
  }
  if (qs.get("q")) {
    const needle = qs.get("q").toLowerCase();
    out = out.filter(
      (m) =>
        String(m.id || "").toLowerCase().includes(needle) ||
        String(m.name || "").toLowerCase().includes(needle) ||
        String(m.description || "").toLowerCase().includes(needle)
    );
  }

  const total = out.length;
  const offset = Math.max(Number(qs.get("offset") || 0), 0);
  const limit = Math.min(Math.max(Number(qs.get("limit") || total), 1), 6000);
  const sliced = out.slice(offset, offset + limit);

  return new Response(
    JSON.stringify({
      version: payload.version,
      generatedAt: payload.generatedAt,
      total,
      limit,
      offset,
      count: sliced.length,
      data: sliced,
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
