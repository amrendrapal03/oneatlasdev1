"use client";

import { useEffect, useState } from "react";

/** In-page tabs that follow the reader down a long record. */
export function SectionNav({ items }: { items: { id: string; label: string }[] }) {
  const [current, setCurrent] = useState(items[0]?.id);
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      const line = 150;
      let next = items[0]?.id;
      for (const item of items) {
        const el = document.getElementById(item.id);
        if (el && el.getBoundingClientRect().top <= line) next = item.id;
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) next = items[items.length - 1]?.id;
      setCurrent(next);
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
    };
  }, [items]);

  return (
    <nav aria-label="On this page" className="strip sticky top-13 z-30 -mx-5 border-b border-hairline bg-canvas px-5 md:-mx-8 md:px-8">
      <div className="tabs">
        {items.map((item) => (
          <a key={item.id} href={`#${item.id}`} className="tab" aria-current={current === item.id ? "location" : undefined}>
            {item.label}
          </a>
        ))}
      </div>
    </nav>
  );
}
