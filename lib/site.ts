import type { IconName } from "@/components/icons";

export type NavItem = { href: string; label: string; icon: IconName; match: readonly string[] };

export const NAV: readonly NavItem[] = [
  { href: "/models/", label: "Models", icon: "rows", match: ["/models", "/model"] },
  { href: "/rankings/", label: "Rankings", icon: "trophy", match: ["/rankings"] },
  { href: "/benchmarks/", label: "Benchmarks", icon: "grid", match: ["/benchmarks"] },
  { href: "/labs/", label: "Labs", icon: "compass", match: ["/labs"] },
  { href: "/providers/", label: "Providers", icon: "building", match: ["/providers"] },
  { href: "/docs/", label: "Docs", icon: "code", match: ["/docs"] },
];

/** Phones have room for four, and the rest sit behind More. */
export const PHONE_NAV = ["/models/", "/rankings/", "/benchmarks/", "/providers/"];

export function isActive(item: { match: readonly string[] }, pathname: string) {
  return item.match.some((prefix) => (prefix === "/" ? pathname === "/" : pathname === prefix || pathname.startsWith(`${prefix}/`)));
}

export const site = {
  name: "OneAtlas",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://oneatlas.dev",
  githubUrl: "https://github.com/amrendrapal03/oneatlasdev1",
  tagline: "Find the right AI model",
  description:
    "Test scores, real costs, and providers for more than 5,000 AI models. See what to use for your work, compare the options, and find where to run them.",
} as const;
