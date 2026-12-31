export async function onRequest(context) {
  const url = new URL(context.request.url);
  const file = url.pathname.split("/").pop();
  const logoUrl = new URL(`/logos/${file}`, url.origin);
  const res = await context.env.ASSETS.fetch(new Request(logoUrl, context.request));
  const headers = new Headers(res.headers);
  headers.set("Content-Type", "image/svg+xml");
  headers.set("Access-Control-Allow-Origin", "*");
  headers.set("Cache-Control", "public, max-age=2592000, stale-while-revalidate=86400");
  return new Response(res.body, { status: res.status, headers });
}
