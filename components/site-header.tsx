import Link from "@/components/link";
import { CommandPalette } from "@/components/command-palette";
import { Logo } from "@/components/logo";
import { Nav } from "@/components/nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { site } from "@/lib/site";

export function SiteHeader() {
  return (
    <header className="band sticky top-0 z-50">
      <div className="wrap flex h-13 items-center gap-3 xl:gap-6">
        <Link href="/" prefetch={true} aria-label="OneAtlas home" className="shrink-0 rounded-lg">
          <Logo />
        </Link>
        <Nav className="hidden lg:flex" />
        <div className="ml-auto flex items-center gap-1">
          <CommandPalette />
          <ThemeToggle />
          <a href={site.githubUrl} target="_blank" rel="noopener noreferrer" aria-label="GitHub repository" title="GitHub" className="icon-btn band-icon max-lg:hidden">
            <svg viewBox="0 0 24 24" className="size-[1.1875rem] fill-current" aria-hidden="true">
              <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.69-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.7 1.25 3.36.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11.02 11.02 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.59.23 2.76.11 3.05.74.81 1.18 1.83 1.18 3.09 0 4.42-2.69 5.39-5.25 5.68.41.35.78 1.06.78 2.13 0 1.54-.01 2.78-.01 3.16 0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
            </svg>
          </a>
        </div>
      </div>
    </header>
  );
}
