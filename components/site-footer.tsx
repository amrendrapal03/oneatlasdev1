import Link from "@/components/link";
import { Logo } from "@/components/logo";
import { site } from "@/lib/site";

const COLUMNS = [
  { title: "Decide", links: [["Pick a model", "/"], ["Models", "/models/"], ["Compare", "/compare/"]] },
  { title: "Evidence", links: [["Rankings", "/rankings/"], ["Benchmarks", "/benchmarks/"], ["Changelog", "/changelog/"]] },
  { title: "Who makes and sells", links: [["Labs", "/labs/"], ["Providers", "/providers/"]] },
  { title: "Developers", links: [["Docs", "/docs/"], ["GitHub", site.githubUrl], ["npm package", "https://www.npmjs.com/package/oneatlas-models"]] },
] as const;

export function SiteFooter() {
  return (
    <footer className="mt-14 border-t border-line">
      <div className="wrap grid gap-8 py-8 md:grid-cols-[minmax(0,1.4fr)_minmax(0,2fr)]">
        <div>
          <Logo />
          <p className="mt-4 text-muted">{site.tagline}</p>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          {COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h2 className="font-semibold">{column.title}</h2>
              <ul className="mt-1.5 flex flex-col gap-1.5">
                {column.links.map(([label, href]) => (
                  <li key={href}>
                    {href.startsWith("http") ? (
                      <a href={href} target="_blank" rel="noopener noreferrer" className="text-muted hover:text-ink">
                        {label}
                      </a>
                    ) : (
                      <Link href={href} className="text-muted hover:text-ink">
                        {label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
    </footer>
  );
}
