import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { BottomNav } from "@/components/nav";
import { CompareTray } from "@/components/compare-tray";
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
            __html: `(function(){if(typeof window==='undefined')return;var o=window.fetch;window.fetch=function(i,n){var r=typeof i==='string'?i:(i instanceof URL?i.href:(i&&i.url?i.url:String(i)));if(r&&r.indexOf('_rsc=')!==-1){try{var a=new URL(r,window.location.href);var p=a.pathname;if(!p.endsWith('.txt')){if(!p.endsWith('/'))p+='/';a.pathname=p+'index.txt';var u=a.toString();if(typeof i==='string'){i=u;}else if(i instanceof URL){i=new URL(u);}else if(typeof Request!=='undefined'&&i instanceof Request){i=new Request(u,i);}else{i=u;}}}catch(e){}}return o.call(this,i,n);};})();`,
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
      </body>
    </html>
  );
}
