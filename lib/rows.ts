import { orderProviders } from "@/lib/data";
import { factsFor } from "@/lib/facts";
import type { Model, ModelRow } from "@/lib/types";

const HEAVY = ["description", "metadata", "tiers", "modes", "over200k", "reasoningOptions"];

/** The slice of a model that the big table needs. */
export function toRow(model: Model): ModelRow {
  const facts = factsFor(model);
  const row = Object.fromEntries(Object.entries(model).filter(([key]) => !HEAVY.includes(key)));
  return { ...(row as Omit<ModelRow, "providers" | "providerCount" | "tested" | "facts">), providers: orderProviders(model), providerCount: model.providers.length, tested: facts.tests > 0, facts };
}
