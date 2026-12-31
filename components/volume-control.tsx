"use client";

import { Choose } from "@/components/choose";
import { setVolume, useVolume, VOLUMES } from "@/lib/workload";

export const VOLUME_CHOICES = VOLUMES.map((item) => ({ value: String(item.tokens), label: `${item.label} tokens a month` }));

/** Sets the monthly volume that every bill on the site is worked out from. */
export function VolumeControl({ label = "Costs at", align = "right" }: { label?: string; align?: "left" | "right" }) {
  const volume = useVolume();
  return (
    <span className="inline-flex items-center gap-1.5 text-[0.9375rem] whitespace-nowrap text-muted">
      {label}
      <Choose label="Monthly tokens" value={String(volume)} options={VOLUME_CHOICES} onChange={(next) => setVolume(Number(next))} align={align} />
    </span>
  );
}
