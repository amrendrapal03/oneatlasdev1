import { providerBrand } from "@/lib/data";
import { arenaKey } from "@/lib/benchmarks";
import { factsFor } from "@/lib/facts";
import type { Facts, Model } from "@/lib/types";

/** Short enough to ship for every model, so unknown values are simply absent. */
export type CompareFacts = Pick<Facts, "tests" | "priced" | "retires" | "moderated" | "tokenizer" | "huggingFace" | "license" | "webSearch" | "effort"> & {
  low?: { name: string; blended: number };
  high?: { name: string; blended: number };
  batch?: { input: number; output: number; blended: number };
  /** Input and output once a prompt passes 200K tokens. */
  long?: [number | null, number | null];
  modes?: string[];
  parameters?: string[];
  interleaved?: boolean;
  arena?: Record<string, number>;
};

export function compareFacts(model: Model): CompareFacts {
  const { low, high, batch, domains, ...rest } = factsFor(model);
  void domains;
  const facts: CompareFacts = rest;
  if (low) facts.low = { name: providerBrand(low.provider).name, blended: low.blended };
  if (high) facts.high = { name: providerBrand(high.provider).name, blended: high.blended };
  if (batch) facts.batch = { input: batch.input, output: batch.output, blended: batch.blended };
  if (model.over200k) facts.long = [model.over200k.input, model.over200k.output];
  if (model.modes.length) facts.modes = model.modes.map((mode) => mode.name);
  if (model.interleaved) facts.interleaved = true;
  const parameters = model.metadata?.supportedParameters ?? [];
  if (parameters.length) facts.parameters = parameters;
  const arena = (model.metadata?.arena ?? []).filter((entry) => entry.elo !== null);
  if (arena.length) facts.arena = Object.fromEntries(arena.map((entry) => [arenaKey(entry.category), entry.elo ?? 0]));
  return facts;
}
