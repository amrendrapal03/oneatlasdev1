"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Ultra-fast, lightweight top progress bar for instant visual feedback on every CTA and link click.
 */
export function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);

  // Complete progress bar when route transition finishes
  useEffect(() => {
    if (loading) {
      const finishTimer = setTimeout(() => {
        setProgress(100);
      }, 0);
      const resetTimer = setTimeout(() => {
        setLoading(false);
        setProgress(0);
      }, 200);
      return () => {
        clearTimeout(finishTimer);
        clearTimeout(resetTimer);
      };
    }
  }, [pathname, searchParams, loading]);

  // Intercept click on internal links to give immediate (<1ms) visual feedback
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;

    const handleClick = (e: MouseEvent) => {
      const anchor = (e.target as HTMLElement).closest("a");
      if (!anchor) return;

      const href = anchor.getAttribute("href");
      if (!href) return;

      // Ignore hash links, external links, mailto, tel, target="_blank", or download links
      if (
        href.startsWith("#") ||
        href.startsWith("http://") ||
        href.startsWith("https://") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        anchor.target === "_blank" ||
        anchor.hasAttribute("download") ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }

      // If clicking the current page with same hash, ignore
      if (href === pathname || href === `${pathname}/`) {
        return;
      }

      // Start progress bar immediately
      setLoading(true);
      setProgress(25);

      clearInterval(interval);
      interval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 85) {
            clearInterval(interval);
            return 85;
          }
          return prev + 15;
        });
      }, 100);
    };

    document.addEventListener("click", handleClick, { capture: true });

    return () => {
      document.removeEventListener("click", handleClick, { capture: true });
      clearInterval(interval);
    };
  }, [pathname]);

  if (!loading && progress === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 right-0 z-[9999] h-[3px] bg-transparent"
    >
      <div
        className="h-full bg-accent shadow-[0_0_8px_rgba(209,77,42,0.8)] transition-all duration-150 ease-out"
        style={{
          width: `${progress}%`,
          opacity: progress === 100 ? 0 : 1,
          transitionProperty: "width, opacity",
        }}
      />
    </div>
  );
}

