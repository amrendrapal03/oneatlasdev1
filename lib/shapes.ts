/*
 * The same number of tokens costs different amounts depending on what they are. Each shape gives
 * the share going in, and how much of that input is repeated and billed at the cached price.
 */

export type Shape = { id: string; label: string; note: string; input: number; cached: number; batch?: boolean };

export const SHAPES: Shape[] = [
  { id: "chat", label: "Chat and support", note: "75% in, 25% out", input: 0.75, cached: 0 },
  { id: "documents", label: "Questions over documents", note: "95% in, half of it cached", input: 0.95, cached: 0.5 },
  { id: "agents", label: "Agents and coding", note: "94% in, 80% of it cached", input: 0.94, cached: 0.8 },
  { id: "writing", label: "Writing and reports", note: "30% in, 70% out", input: 0.3, cached: 0 },
  { id: "overnight", label: "Overnight batch", note: "Chat mix at batch prices", input: 0.75, cached: 0, batch: true },
];

export type ShapePrices = { input: number; output: number; cacheRead: number | null; batch: number | null };

/** Blended USD per 1M tokens for one kind of work, or null when the model has no such price. */
export function shapeCost(prices: ShapePrices, shape: Shape) {
  if (shape.batch) return prices.batch;
  const repeated = prices.cacheRead ?? prices.input;
  return shape.input * ((1 - shape.cached) * prices.input + shape.cached * repeated) + (1 - shape.input) * prices.output;
}
