import { cn } from "@/lib/cn";
import type { Brand } from "@/lib/types";

const SIZES = {
  xs: "h-5 w-5 rounded-[5px] text-[0.55rem]",
  sm: "h-6 w-6 rounded-md text-[0.6rem]",
  md: "h-7 w-7 rounded-lg text-[0.65rem]",
  lg: "h-10 w-10 rounded-[10px] text-[0.85rem]",
  xl: "h-14 w-14 rounded-2xl text-[1.1rem]",
} as const;

function initials(name: string) {
  const words = name.replace(/[^A-Za-z0-9 ]+/g, " ").trim().split(/\s+/);
  if (words.length > 1) return (words[0][0] + words[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

/** The lab or provider's own mark, or its initials when it has none. */
export function BrandLogo({
  brand,
  size = "md",
  className,
}: {
  brand: Brand;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  if (!brand.logo) {
    return (
      <span className={cn("brand brand-mono", SIZES[size], className)} title={brand.name} aria-hidden="true">
        {initials(brand.name)}
      </span>
    );
  }
  return (
    <span className={cn("brand", SIZES[size], className)} title={brand.name}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/logos/${brand.id}.svg`} alt="" loading="lazy" decoding="async" />
    </span>
  );
}

export function BrandStack({
  brands,
  extra = 0,
  size = "xs",
}: {
  brands: Brand[];
  extra?: number;
  size?: keyof typeof SIZES;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="stack inline-flex items-center">
        {brands.map((brand) => (
          <BrandLogo key={brand.id} brand={brand} size={size} />
        ))}
      </span>
      {extra > 0 ? <span className="mono text-[0.72rem] text-muted">+{extra}</span> : null}
    </span>
  );
}
