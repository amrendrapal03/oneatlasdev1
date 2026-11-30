import Link from "next/link";
import { Logo } from "@/components/logo";
import { snapshotDate } from "@/lib/data";
import { NAV, site } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="wrap flex flex-col gap-4 py-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <Logo />
          <p className="text-[0.78rem] text-muted">{site.tagline}</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2 text-[0.8rem]">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="text-muted hover:text-ink">
              {item.label}
            </Link>
          ))}
        </nav>
        <p className="mono text-[0.72rem] text-faint">Updated {snapshotDate()}</p>
      </div>
    </footer>
  );
}
