"use client";

import { useEffect, useRef, useState } from "react";
import Link from "@/components/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/icons";
import { cn } from "@/lib/cn";
import { isActive, NAV, PHONE_NAV } from "@/lib/site";

export function Nav({ className }: { className?: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Primary" className={cn("items-center", className)}>
      {NAV.map((item) => (
        <Link key={item.href} href={item.href} prefetch={true} aria-current={isActive(item, pathname) ? "page" : undefined} className="nav-link">
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

const slot = "flex h-full w-full flex-col items-center justify-center gap-1 text-[0.75rem]";

function Slot({ icon, label, on }: { icon: IconName; label: string; on: boolean }) {
  return (
    <>
      <span className={cn("inline-flex h-6 items-center justify-center", on && "text-accent")}>
        <Icon name={icon} size={19} />
      </span>
      {label}
    </>
  );
}

/** Phones and tablets get the same destinations within thumb reach. */
export function BottomNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLElement>(null);
  const main = NAV.filter((item) => PHONE_NAV.includes(item.href));
  const more = NAV.filter((item) => !PHONE_NAV.includes(item.href));
  const inMore = more.some((item) => isActive(item, pathname));

  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <nav ref={root} aria-label="Primary" className="fixed inset-x-0 bottom-0 z-50 border-t border-hairline bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
      {open ? (
        <ul id="more-pages" className="absolute right-0 bottom-full w-56 border border-line bg-surface py-1.5 shadow-[var(--shadow-pop)]">
          {more.map((item) => (
            <li key={item.href}>
              <Link href={item.href} onClick={() => setOpen(false)} aria-current={isActive(item, pathname) ? "page" : undefined} className={cn("flex items-center gap-3 px-4 py-2.5", isActive(item, pathname) ? "font-semibold text-accent" : "text-ink")}>
                <Icon name={item.icon} size={18} />
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      <ul className="grid h-15 grid-cols-5">
        {main.map((item) => {
          const on = isActive(item, pathname);
          return (
            <li key={item.href}>
              <Link href={item.href} onClick={() => setOpen(false)} aria-current={on ? "page" : undefined} className={cn(slot, on ? "font-semibold text-ink" : "text-muted")}>
                <Slot icon={item.icon} label={item.label} on={on} />
              </Link>
            </li>
          );
        })}
        <li>
          <button type="button" aria-expanded={open} aria-controls="more-pages" onClick={() => setOpen((value) => !value)} className={cn(slot, open || inMore ? "font-semibold text-ink" : "text-muted")}>
            <Slot icon="down" label="More" on={open || inMore} />
          </button>
        </li>
      </ul>
    </nav>
  );
}
