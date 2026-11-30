import { readFileSync } from "node:fs";
import path from "node:path";
import type { Brand, Catalog, Lab, Model, ModelRow, Offering, Provider } from "@/lib/types";

/*
 * Server-only access to the synced catalog. `npm run sync` refreshes the JSON files.
 */

let catalog: Catalog | null = null;
let offerings: Record<string, Offering[]> | null = null;

function readJson<T>(file: string): T {
  return JSON.parse(readFileSync(path.join(process.cwd(), "data", file), "utf8")) as T;
}

export function getCatalog(): Catalog {
  catalog ??= readJson<Catalog>("catalog.json");
  return catalog;
}

function offeringsMap() {
  offerings ??= readJson<Record<string, Offering[]>>("offerings.json");
  return offerings;
}

let modelIndex: Map<string, Model> | null = null;
let labIndex: Map<string, Lab> | null = null;
let providerIndex: Map<string, Provider> | null = null;

export function listModels() {
  return getCatalog().models;
}

export function getModel(id: string) {
  modelIndex ??= new Map(listModels().map((model) => [model.id, model]));
  return modelIndex.get(id) ?? null;
}

export function listLabs() {
  return getCatalog().labs;
}

export function getLab(id: string) {
  labIndex ??= new Map(listLabs().map((lab) => [lab.id, lab]));
  return labIndex.get(id) ?? null;
}

export function listProviders() {
  return getCatalog().providers.filter((provider) => provider.modelCount > 0);
}

export function getProvider(id: string) {
  providerIndex ??= new Map(getCatalog().providers.map((provider) => [provider.id, provider]));
  return providerIndex.get(id) ?? null;
}

export function offeringsFor(modelId: string): Offering[] {
  return offeringsMap()[modelId] ?? [];
}

export function offeringsByProvider(providerId: string) {
  const rows: { model: Model; offering: Offering }[] = [];
  for (const model of listModels()) {
    for (const offering of offeringsFor(model.id)) {
      if (offering.providerId === providerId) rows.push({ model, offering });
    }
  }
  return rows;
}

export function labBrands(): Record<string, Brand> {
  return Object.fromEntries(
    listLabs().map((lab) => [lab.id, { id: lab.id, name: lab.name, logo: lab.logo }]),
  );
}

export function providerBrands(): Record<string, Brand> {
  return Object.fromEntries(
    getCatalog().providers.map((provider) => [
      provider.id,
      { id: provider.id, name: provider.name, logo: provider.logo },
    ]),
  );
}

export function labBrand(id: string): Brand {
  const lab = getLab(id);
  return { id, name: lab?.name ?? id, logo: lab?.logo ?? false };
}

export function providerBrand(id: string): Brand {
  const provider = getProvider(id);
  return { id, name: provider?.name ?? id, logo: provider?.logo ?? false };
}

/** The lab's own API first, then the providers that carry the most models. */
export function orderProviders(model: Model) {
  const weight = (id: string) =>
    (id === model.lab ? 1e6 : 0) + (id === model.primaryProvider ? 5e5 : 0) + (getProvider(id)?.modelCount ?? 0);
  return [...model.providers].sort((a, b) => weight(b) - weight(a));
}

export function toRow(model: Model): ModelRow {
  const row = { ...model } as Record<string, unknown>;
  delete row.description;
  delete row.openrouter;
  delete row.tiers;
  delete row.modes;
  delete row.over200k;
  delete row.reasoningOptions;
  return { ...(row as unknown as Omit<ModelRow, "providers" | "providerCount">), providers: orderProviders(model), providerCount: model.providers.length };
}

/** ISO date (YYYY-MM-DD) of the catalog snapshot. */
export function snapshotDay() {
  return getCatalog().generatedAt.slice(0, 10);
}

export function snapshotDate() {
  return new Date(getCatalog().generatedAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}
