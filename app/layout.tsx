import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { BottomNav } from "@/components/nav";
import { CompareTray } from "@/components/compare-tray";
import { FastNav } from "@/components/fast-nav";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { site } from "@/lib/site";
import "./globals.css";

// Served from the repo (SIL Open Font License), so builds never depend on a font download.
const sans = localFont({ src: "./fonts/hanken-grotesk.woff2", variable: "--font-hanken", weight: "100 900", fallback: ["system-ui", "sans-serif"] });
const head = localFont({ src: "./fonts/familjen-grotesk.woff2", variable: "--font-familjen", weight: "400 700", fallback: ["system-ui", "sans-serif"] });

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#3a26ff",
};

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name}: ${site.tagline}`, template: `%s · ${site.name}` },
  description: site.description,
  applicationName: site.name,
  openGraph: {
    title: `${site.name}: ${site.tagline}`,
    description: site.description,
    siteName: site.name,
    type: "website",
  },
  twitter: { card: "summary", title: site.name, description: site.description },
};

/**
 * Static hosting needs a little help with the router's requests. Runs in the browser, so it can
 * use nothing from outside itself.
 */
function speedUpFetch() {
  const real = window.fetch;
  window.fetch = function (input, init) {
    try {
      const address = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      const url = new URL(address, window.location.href);
      const method = (init?.method ?? "GET").toUpperCase();
      if (url.origin === window.location.origin) {
        // The router asks whether a page has moved before it loads it. Ours have not, so answer at once.
        if (method === "HEAD") return Promise.resolve(new Response(null, { status: 200 }));
        if (url.searchParams.has("_rsc")) {
          url.searchParams.delete("_rsc");
          if (!url.pathname.endsWith(".txt")) url.pathname = `${url.pathname.replace(/\/$/, "")}/index.txt`;
          // Names with a dot in them, such as gpt-6.3, are pages in a folder like any other.
          else if (!/\/(index|__next[^/]*)\.txt$/.test(url.pathname)) url.pathname = url.pathname.replace(/\.txt$/, "/index.txt");
          return real.call(this, url.toString(), init);
        }
      }
    } catch {
      // Fall through to an ordinary request.
    }
    return real.call(this, input, init);
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${sans.variable} ${head.variable}`}>
      <head>
        {/* Apply the saved theme before first paint. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("oneatlas:theme");if(t==="dark")document.documentElement.dataset.theme=t}catch(e){}`,
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `(${speedUpFetch.toString()})()`,
          }}
        />
      </head>
      <body suppressHydrationWarning>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[200] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-on-primary"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main">{children}</main>
        <SiteFooter />
        <CompareTray />
        <BottomNav />
        <FastNav />
      </body>
    </html>
  );
}
