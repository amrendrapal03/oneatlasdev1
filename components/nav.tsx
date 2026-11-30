"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { NAV } from "@/lib/site";

export function Nav({ className }: { className?: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Primary" className={cn("flex items-center gap-1", className)}>
      {NAV.map((item) => {
        const on = item.match.some((prefix) =>
          prefix === "/" ? pathname === "/" || pathname.startsWith("/models") : pathname.startsWith(prefix),
        );
        return (
          <Link
            key={item.href}
            href={item.href}
            prefetch={true}
            aria-current={on ? "page" : undefined}
            className={cn(
              "rounded-lg px-2.5 py-1.5 text-[0.84rem] font-medium whitespace-nowrap transition-colors",
              on ? "bg-sunken text-ink" : "text-muted hover:text-ink",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
