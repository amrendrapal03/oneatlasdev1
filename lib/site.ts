export const NAV = [
  { href: "/", label: "Models", match: ["/", "/models"] },
  { href: "/rankings/", label: "Rankings", match: ["/rankings"] },
  { href: "/benchmarks/", label: "Benchmarks", match: ["/benchmarks"] },
  { href: "/labs/", label: "Labs", match: ["/labs"] },
  { href: "/providers/", label: "Providers", match: ["/providers"] },
  { href: "/compare/", label: "Compare", match: ["/compare"] },
  { href: "/changelog/", label: "Changelog", match: ["/changelog"] },
  { href: "/docs/", label: "Docs", match: ["/docs"] },
] as const;

export const site = {
  name: "OneAtlas",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://oneatlas.dev",
  githubUrl: "https://github.com/amrendrapal03/oneatlasdev1",
  tagline: "Every AI model, side by side.",
  description:
    "Compare every AI model: context, price, capabilities, providers, rankings, and benchmarks.",
} as const;
