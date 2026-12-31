import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Source_Serif_4 } from "next/font/google";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { site } from "@/lib/site";
import "./globals.css";

const sans = Geist({ variable: "--font-geist", subsets: ["latin"] });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const serif = Source_Serif_4({ variable: "--font-serif", subsets: ["latin"], axes: ["opsz"] });

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#faf9f5",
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
    <html lang="en" suppressHydrationWarning className={`${sans.variable} ${mono.variable} ${serif.variable}`}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){if(typeof window==='undefined')return;var o=window.fetch;window.fetch=function(i,n){var r=typeof i==='string'?i:(i instanceof URL?i.href:(i&&i.url?i.url:String(i)));if(r&&r.indexOf('_rsc=')!==-1){try{var a=new URL(r,window.location.href);var p=a.pathname;if(!p.endsWith('.txt')){if(!p.endsWith('/'))p+='/';a.pathname=p+'index.txt';var u=a.toString();if(typeof i==='string'){i=u;}else if(i instanceof URL){i=new URL(u);}else if(typeof Request!=='undefined'&&i instanceof Request){i=new Request(u,i);}else{i=u;}}}catch(e){}}return o.call(this,i,n);};})();`,
          }}
        />
      </head>
      <body suppressHydrationWarning>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[200] focus:rounded-lg focus:bg-ink focus:px-3 focus:py-2 focus:text-on-ink"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
