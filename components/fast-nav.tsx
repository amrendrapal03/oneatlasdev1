"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ALL_URL, load, TESTED_URL, warm } from "@/lib/remote";
import { shardUrl } from "@/lib/shard";
import { NAV } from "@/lib/site";
import type { TableFile } from "@/lib/table-file";
import { unpackRows } from "@/lib/pack";
import { lateModel, loadSearch } from "@/lib/unbuilt";

/*
 * Makes clicks feel instant. The pages in the menu load quietly once the current page is ready,
 * and any other page starts loading when someone points at, touches, or tabs to its link, which
 * is usually a quarter of a second before they press it.
 */

const idle = (task: () => void) => (typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(task, { timeout: 1200 }) : window.setTimeout(task, 200));

/**
 * One small page of each kind. Loading it brings in the code that every page of that kind needs,
 * so opening any other lab, provider, model, or board takes a single request.
 */
const EXAMPLES = ["/models/openai/gpt-oss-120b/", "/labs/302ai/", "/providers/anthropic/", "/rankings/intelligence/", "/benchmarks/hle/", "/compare/"];

let warmed = false;

/**
 * Marks that nearly every table shows, so the next page does not fill in logo by logo. Fetched a
 * few at a time, so a click never has to wait behind them.
 */
function warmLogos({ labs, providers }: TableFile) {
  if (warmed) return;
  warmed = true;
  const ids = [...new Set([...unpackRows(labs).slice(0, 40), ...unpackRows(providers).slice(0, 30)].filter((brand) => brand.logo).map((brand) => brand.id))];
  const next = () => {
    const id = ids.shift();
    if (!id) return;
    const image = new Image();
    image.fetchPriority = "low";
    image.onload = image.onerror = next;
    image.src = `/logos/${id}.svg`;
  };
  next();
  next();
}

export function FastNav() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    let live = true;
    const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saver) return;
    // In order of how likely they are to be needed, each once the one before has had its turn.
    const timers: number[] = [];
    const later = (delay: number, task: () => void) => timers.push(window.setTimeout(() => idle(() => live && task()), delay));
    later(0, () => NAV.forEach((item) => router.prefetch(item.href)));
    later(400, () => EXAMPLES.forEach((href) => router.prefetch(href)));
    later(1500, () => router.prefetch("/"));
    later(2000, () => void loadSearch().catch(() => undefined));
    later(3000, () => void load<TableFile>(TESTED_URL).then(warmLogos, () => undefined));
    return () => {
      live = false;
      timers.forEach(clearTimeout);
    };
  }, [router]);

  useEffect(() => {
    const seen = new Set<string>();
    const aim = (event: Event) => {
      const link = (event.target as Element | null)?.closest?.("a[href^='/'], [data-href]");
      const href = link?.getAttribute("href") ?? link?.getAttribute("data-href");
      if (!href || seen.has(href) || /\.(json|xml)$/.test(href)) return;
      seen.add(href);
      const url = new URL(href, window.location.origin);
      const id = lateModel(url.pathname);
      if (id) {
        warm(shardUrl(id));
        const hint = document.createElement("link");
        hint.rel = "prefetch";
        hint.href = url.pathname;
        document.head.append(hint);
        return;
      }
      if (url.pathname === "/models/" && url.searchParams.get("show") === "all") warm(ALL_URL);
      if (url.pathname === "/compare/") for (const model of (url.searchParams.get("m") ?? "").split(",").filter(Boolean)) warm(shardUrl(model));
      router.prefetch(href);
    };
    // Pages drawn in the browser are plain page loads, so skip the router's failed attempt first.
    const press = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href^='/models/']");
      if (!link || link.target === "_blank" || !lateModel(link.pathname)) return;
      event.preventDefault();
      window.location.assign(link.href);
    };
    const quiet = { passive: true, capture: true } as const;
    for (const kind of ["pointerover", "touchstart", "focusin", "pointerdown"]) document.addEventListener(kind, aim, quiet);
    document.addEventListener("click", press, true);
    return () => {
      for (const kind of ["pointerover", "touchstart", "focusin", "pointerdown"]) document.removeEventListener(kind, aim, quiet);
      document.removeEventListener("click", press, true);
    };
  }, [pathname, router]);

  return null;
}
