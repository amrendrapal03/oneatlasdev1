import { DOMAIN_BENCHMARKS, scoreOf } from "@/lib/benchmarks";
import { offeringsFor } from "@/lib/data";
import { blendedPrice } from "@/lib/format";
import type { Facts, Listing, Model, Offering } from "@/lib/types";

/*
 * What the catalog knows about a model beyond its own row: how far its price moves between
 * providers, what batch jobs cost, and the details developers and buyers ask about.
 */

const BATCH = /[:(-]batch\)?$/i;
/** Listings that trade speed or reliability for price, or the other way round. */
const SPECIAL = /(low-cost|spot|flex|priority|fast|turbo|:free|@eu|:nitro|:floor)/i;

function listing(offering: Offering): Listing | null {
  const { input, output } = offering.cost;
  const blended = blendedPrice(input, output);
  return blended ? { provider: offering.providerId, input: input ?? 0, output: output ?? 0, blended } : null;
}

/** Listings sold on ordinary terms, cheapest first. Equal prices go to the lab, then its main provider. */
function standardListings(model: Model): Listing[] {
  const slug = model.id.split("/").pop() ?? "";
  const weight = (id: string) => (id === model.lab ? 2 : id === model.primaryProvider ? 1 : 0);
  return offeringsFor(model.id)
    .filter((offering) => !BATCH.test(offering.modelId) && !SPECIAL.test(offering.modelId.replace(slug, "")))
    .flatMap((offering) => listing(offering) ?? [])
    .sort((a, b) => a.blended - b.blended || weight(b.provider) - weight(a.provider));
}

/** Everyone selling at the lowest standard price, when prices differ at all. */
export function cheapestSellers(model: Model): string[] {
  const all = standardListings(model);
  if (all.length < 2 || all[0].blended === all[all.length - 1].blended) return [];
  return [...new Set(all.filter((item) => item.blended === all[0].blended).map((item) => item.provider))];
}

const cache = new Map<string, Facts>();

export function factsFor(model: Model): Facts {
  const known = cache.get(model.id);
  if (known) return known;

  const standard = standardListings(model);
  let batch: Listing | null = null;
  for (const offering of offeringsFor(model.id)) {
    const item = BATCH.test(offering.modelId) ? listing(offering) : null;
    if (item && (!batch || item.blended < batch.blended)) batch = item;
  }

  const domains: Record<string, number> = {};
  for (const bench of DOMAIN_BENCHMARKS) {
    const value = scoreOf(model, bench.key);
    if (value !== null) domains[bench.key] = value;
  }
  const main = [model.intelligence, model.coding, model.arenaElo].filter((value) => value !== null).length;

  const facts: Facts = { tests: main + Object.keys(domains).length };
  if (Object.keys(domains).length) facts.domains = domains;
  if (standard.length > 1) {
    facts.low = standard[0];
    facts.high = standard[standard.length - 1];
    facts.priced = new Set(standard.map((item) => item.provider)).size;
  }
  if (batch) facts.batch = batch;
  if (model.reasoningOptions.length) facts.effort = model.reasoningOptions;
  const meta = model.metadata;
  if (meta?.expiration) facts.retires = meta.expiration;
  if (meta?.moderated !== null && meta?.moderated !== undefined) facts.moderated = meta.moderated;
  if (meta?.tokenizer && meta.tokenizer !== "Other") facts.tokenizer = meta.tokenizer;
  if (meta?.huggingFace) facts.huggingFace = meta.huggingFace;
  if (meta?.license) facts.license = meta.license;
  if (meta?.pricing.webSearch) facts.webSearch = meta.pricing.webSearch;
  cache.set(model.id, facts);
  return facts;
}
