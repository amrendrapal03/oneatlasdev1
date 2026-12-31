function escapeAttr(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** Same sum as lib/shard.ts: which small file holds a model's record. */
function shardOf(id) {
  let sum = 0;
  for (let at = 0; at < id.length; at++) sum = (sum * 31 + id.charCodeAt(at)) % 65521;
  return (sum % 256).toString(16).padStart(2, "0");
}

export async function onRequest(context) {
  const url = new URL(context.request.url);

  // Rewrite /oneatlas/svg/{id}.svg, /svg/{id}.svg, or /logos/labs/{lab}.svg -> /logos/{id}.svg
  if (
    url.pathname.startsWith("/oneatlas/svg/") ||
    url.pathname.startsWith("/svg/") ||
    url.pathname.startsWith("/logos/labs/")
  ) {
    const file = url.pathname.split("/").pop();
    const logoUrl = new URL(`/logos/${file}`, url.origin);
    const res = await context.env.ASSETS.fetch(new Request(logoUrl, context.request));
    const headers = new Headers(res.headers);
    headers.set("Content-Type", "image/svg+xml");
    headers.set("Access-Control-Allow-Origin", "*");
    headers.set("Cache-Control", "public, max-age=2592000, stale-while-revalidate=86400");
    return new Response(res.body, { status: res.status, headers });
  }

  // Next.js App Router RSC static export rewrite
  if (url.searchParams.has("_rsc") || context.request.headers.get("rsc") === "1") {
    let pathname = url.pathname;
    if (!pathname.endsWith(".txt")) {
      if (!pathname.endsWith("/")) {
        pathname += "/";
      }
      url.pathname = `${pathname}index.txt`;
      const rscRes = await context.env.ASSETS.fetch(url);
      if (rscRes.status !== 404) return rscRes;
    }
  }

  const res = await context.env.ASSETS.fetch(context.request);

  // Models without a page of their own share one, filled in from a small record.
  if (res.status === 404 && url.pathname.startsWith("/models/") && !url.pathname.endsWith(".txt")) {
    const modelId = decodeURIComponent(url.pathname.replace(/^\/models\//, "").replace(/\/+$/, ""));
    const [fbRes, recordRes] = await Promise.all([
      context.env.ASSETS.fetch(new Request(new URL("/model/index.html", url.origin), context.request)),
      context.env.ASSETS.fetch(new URL(`/data/m/${shardOf(modelId)}.json`, url.origin)),
    ]);

    let model = null;
    if (recordRes.ok) {
      const records = await recordRes.json();
      model = records[modelId]?.model || null;
    }

    if (!model) {
      return new Response(fbRes.body, { status: 404, headers: fbRes.headers });
    }

    const title = `${model.name} by ${model.lab}: pricing, context, benchmarks`;
    const desc =
      model.description ||
      `${model.name} from ${model.lab}. Compare pricing, context window, capabilities, and ${model.offering_count || 1} providers on OneAtlas.`;
    const canonical = `${url.origin}/models/${model.id}/`;
    const ldJson = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: model.name,
      applicationCategory: "AIModel",
      description: desc,
      url: canonical,
      author: { "@type": "Organization", name: model.lab },
    });

    const headers = new Headers(fbRes.headers);
    headers.set("Cache-Control", "public, max-age=300, stale-while-revalidate=86400");

    return new HTMLRewriter()
      .on("title", {
        element(el) {
          el.setInnerContent(title);
        },
      })
      .on('meta[name="description"]', {
        element(el) {
          el.setAttribute("content", desc);
        },
      })
      .on("head", {
        element(el) {
          el.append(`<link rel="canonical" href="${escapeAttr(canonical)}" />`, { html: true });
          el.append(`<script type="application/ld+json">${ldJson}</script>`, { html: true });
        },
      })
      .transform(new Response(fbRes.body, { status: 200, headers }));
  }

  return res;
}
