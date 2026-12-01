interface Env {
  ASSETS: {
    fetch: typeof fetch;
  };
}

export const onRequest: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url);
  if (url.searchParams.has("_rsc") || context.request.headers.get("rsc") === "1") {
    let pathname = url.pathname;
    if (!pathname.endsWith(".txt")) {
      if (!pathname.endsWith("/")) {
        pathname += "/";
      }
      url.pathname = `${pathname}index.txt`;
      return context.env.ASSETS.fetch(url);
    }
  }
  return context.env.ASSETS.fetch(context.request);
};
