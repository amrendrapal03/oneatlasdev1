"use client";

import { Icon } from "@/components/icons";

/** Switches between light and dark, and remembers the choice. The site opens in light. */
export function ThemeToggle() {
  function flip() {
    const root = document.documentElement;
    const dark = root.dataset.theme === "dark";
    const next = dark ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem("oneatlas:theme", next);
    } catch {
      // Without storage the choice lasts until the next full page load.
    }
  }
  return (
    <button type="button" onClick={flip} className="icon-btn band-icon" aria-label="Switch between light and dark theme" title="Light or dark theme">
      <span className="theme-light"><Icon name="moon" size={19} /></span>
      <span className="theme-dark"><Icon name="sun" size={19} /></span>
    </button>
  );
}
