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
  // Zero-404 fallback for all 5,828 /models/* routes not statically pre-rendered
  if (res.status === 404 && url.pathname.startsWith("/models/")) {
    const fallbackUrl = new URL("/model/index.html", url.origin);
    const fbRes = await context.env.ASSETS.fetch(new Request(fallbackUrl, context.request));
    return new Response(fbRes.body, {
      status: 200,
      headers: fbRes.headers,
    });
  }
  return res;
}
