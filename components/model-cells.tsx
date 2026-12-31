"use client";

import Link from "@/components/link";
import { BrandLogo, BrandStack } from "@/components/brand-logo";
import { CompareToggle } from "@/components/compare-tray";
import { Icon, ModalityIcon } from "@/components/icons";
import { cn } from "@/lib/cn";
import { formatBill, formatPrice, formatTokens, MODALITY_LABEL, modelHref, monthlyBill, providerHref } from "@/lib/format";
import type { Brand } from "@/lib/types";
import { useVolume } from "@/lib/workload";

/* Cells shared by every table, so a value looks the same wherever it appears. */

export const brandOf = (map: Record<string, Brand>, id: string): Brand => map[id] ?? { id, name: id, logo: false };

export const Unknown = () => <span className="text-faint" aria-label="Unknown">—</span>;

export function Text({ value, quiet = false }: { value: string; quiet?: boolean }) {
  return value === "—" ? <Unknown /> : <span className={cn("num truncate", quiet && "text-ink-2")}>{value}</span>;
}

export const Tokens = ({ value }: { value: number | null }) => <Text value={formatTokens(value)} />;

export function Price({ value }: { value: number | null }) {
  if (value === 0) return <span>Free</span>;
  return <Text value={formatPrice(value)} />;
}

export function ModelName({ id, name, lab, note, isNew = false, hash = "", compare = true }: { id: string; name: string; lab: Brand; note?: string; isNew?: boolean; hash?: string; compare?: boolean }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      {compare ? <CompareToggle pick={{ id, name, lab }} /> : null}
      <BrandLogo brand={lab} size="sm" />
      <span className="flex min-w-0 items-baseline gap-2">
        <Link href={`${modelHref(id)}${hash}`} prefetch={false} title={id} className="shrink-0 truncate font-medium hover:text-primary" style={{ maxWidth: note === "" ? "100%" : "82%" }}>
          {name}
        </Link>
        {isNew ? <span className="shrink-0 text-[0.8125rem] font-semibold text-accent">New</span> : null}
        {isNew ? null : <span className="min-w-0 truncate text-[0.8125rem] text-muted">{note ?? lab.name}</span>}
      </span>
    </span>
  );
}

/** A provider's name, linked when it has a page. */
export function ProviderLink({ brand, className }: { brand: Brand; className?: string }) {
  if (brand.unlisted) return <span className={className}>{brand.name}</span>;
  return (
    <Link href={providerHref(brand.id)} prefetch={false} className={cn(className, "hover:text-primary")}>
      {brand.name}
    </Link>
  );
}

export function Bill({ input, output }: { input: number | null; output: number | null }) {
  const bill = monthlyBill(input, output, useVolume());
  if (bill === null) return <Unknown />;
  return bill === 0 ? <span>Free</span> : <span className="font-semibold">{formatBill(bill)}</span>;
}

export function Flag({ value, label }: { value: boolean | null; label: string }) {
  if (value === null) return <Unknown />;
  return (
    <span role="img" aria-label={`${label}: ${value ? "yes" : "no"}`} className={value ? "text-ink" : "text-faint"}>
      <Icon name={value ? "check" : "dash"} size={17} strokeWidth={value ? 2 : 1.4} />
    </span>
  );
}

export function ModalityList({ list }: { list: readonly string[] }) {
  if (list.length === 0) return <Unknown />;
  // PDFs are files, and the two share an icon, so one is enough.
  const shown = list.includes("pdf") ? list.filter((kind) => kind !== "file") : list;
  return (
    <span className="inline-flex items-center gap-1.5 text-ink-2" role="img" aria-label={list.map((kind) => MODALITY_LABEL[kind] ?? kind).join(", ")}>
      {shown.map((kind) => (
        <span key={kind} title={MODALITY_LABEL[kind] ?? kind}>
          <ModalityIcon kind={kind} />
        </span>
      ))}
    </span>
  );
}

export function Weights({ open }: { open: boolean | null }) {
  if (open === null) return <Unknown />;
  return open ? <span>Open</span> : <span className="text-muted">Closed</span>;
}

export function ProviderStack({ ids, count, map }: { ids: readonly string[]; count: number; map: Record<string, Brand> }) {
  return (
    <span className="inline-flex items-center gap-2">
      <BrandStack brands={ids.slice(0, 3).map((id) => brandOf(map, id))} />
      <span className="num text-ink-2">{count}</span>
    </span>
  );
}
