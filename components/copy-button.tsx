"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";

export function CopyButton({ value, label = "Copy" }: { value: string | (() => string); label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(typeof value === "string" ? value : value()).then(() => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1400);
        });
      }}
      className="inline-flex h-7 shrink-0 items-center gap-1.5 px-1 text-[0.8125rem] font-medium text-primary hover:underline"
      aria-label={copied ? "Copied" : typeof value === "string" ? `${label}: ${value}` : label}
    >
      <Icon name={copied ? "check" : "copy"} size={14} />
      <span aria-live="polite">{copied ? "Copied" : label}</span>
    </button>
  );
}
