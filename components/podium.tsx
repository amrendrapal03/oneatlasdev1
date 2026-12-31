import Link from "@/components/link";
import { labBrand } from "@/lib/data";
import { modelHref } from "@/lib/format";
import type { Model } from "@/lib/types";

/** First, second, and third, large enough to read from across a meeting room. */
export function Podium({ rows }: { rows: { model: Model; display: string }[] }) {
  return (
    <ol className="podium">
      {rows.slice(0, 3).map(({ model, display }) => (
        <li key={model.id}>
          <span className="podium-score">{display}</span>
          <span className="min-w-0">
            <Link href={modelHref(model.id)} prefetch={false} className="block truncate text-[1.125rem] leading-tight font-semibold hover:underline">
              {model.name}
            </Link>
            <span className="mt-0.5 block truncate text-[0.875rem] text-[var(--band-soft)]">
              {labBrand(model.lab).name}, {model.openWeights ? "open" : "closed"}, {model.providers.length} {model.providers.length === 1 ? "provider" : "providers"}
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
}
