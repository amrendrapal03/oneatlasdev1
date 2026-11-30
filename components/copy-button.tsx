"use client";

import { useState } from "react";
import { CheckIcon } from "@/components/icons";

export function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(value).then(() => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1400);
        });
      }}
      className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-md border border-line bg-surface px-2 text-[0.7rem] font-medium text-muted hover:text-ink"
      aria-label={`${label} ${value}`}
    >
      {copied ? <CheckIcon size={12} /> : null}
      {copied ? "Copied" : label}
    </button>
  );
}
