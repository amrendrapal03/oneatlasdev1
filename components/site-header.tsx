import Link from "next/link";
import { CommandPalette } from "@/components/command-palette";
import { Logo } from "@/components/logo";
import { Nav } from "@/components/nav";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-surface/90 backdrop-blur-md">
      <div className="wrap flex h-14 items-center gap-4">
        <Link href="/" prefetch={true} aria-label="OneAtlas home" className="shrink-0">
          <Logo />
        </Link>
        <Nav className="hidden md:flex" />
        <div className="ml-auto">
          <CommandPalette />
        </div>
      </div>
      <div className="wrap strip -mt-1 pb-2 md:hidden">
        <Nav />
      </div>
    </header>
  );
}
