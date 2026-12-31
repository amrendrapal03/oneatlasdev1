import { cn } from "@/lib/cn";
import { scoreText } from "@/lib/verdict";

/** A score as plain text. The best in its column is set in coral. */
export function Score({ value, elo = false, top = false }: { value: number | null | undefined; elo?: boolean; top?: boolean }) {
  if (value === null || value === undefined) return <span className="text-faint" aria-label="Not scored">—</span>;
  return <span className={cn("font-semibold", top && "text-accent")}>{scoreText(value, elo)}</span>;
}
