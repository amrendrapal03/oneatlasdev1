#!/usr/bin/env node
/**
 * Generates production static JSON API endpoints in public/:
 *   - public/api.json       (models.dev-style keyed catalog)
 *   - public/models.json    (5,828 unique models array)
 *   - public/providers.json (470 providers array)
 *   - public/index.json     (lightweight manifest)
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const CATALOG_PATH = path.join(ROOT, "data", "catalog.json");
const OFFERINGS_PATH = path.join(ROOT, "data", "offerings.json");
const PUBLIC_DIR = path.join(ROOT, "public");
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://oneatlas.dev").replace(/\/+$/, "");

const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, "utf8"));
const offerings = JSON.parse(fs.readFileSync(OFFERINGS_PATH, "utf8"));

const providersMap = {};
const providersList = catalog.providers.map((p) => {
  const entry = {
    id: p.id,
    name: p.name,
    doc: p.doc ?? null,
    npm: p.npm ?? null,
    env: p.env ?? [],
    api: p.api ?? null,
    logo_url: `${SITE_URL}/logos/${encodeURIComponent(p.id)}.svg`,
    svg_url: `${SITE_URL}/oneatlas/svg/${encodeURIComponent(p.id)}.svg`,
    model_count: p.modelCount ?? 0,
    lab_count: p.labCount ?? 0,
  };
  providersMap[p.id] = entry;
  return entry;
});

const modelsMap = {};
const modelsList = catalog.models.map((m) => {
  const entry = {
    id: m.id,
    name: m.name,
    lab: m.lab,
    family: m.family ?? null,
    description: m.description ?? null,
    type: m.type ?? "text",
    status: m.status ?? "active",
    open_weights: Boolean(m.openWeights),
    reasoning: Boolean(m.reasoning),
    tool_call: Boolean(m.toolCall),
    structured_output: m.structuredOutput ?? null,
    temperature: m.temperature ?? null,
    attachment: Boolean(m.attachment),
    modalities: {
      input: m.input ?? ["text"],
      output: m.output ?? ["text"],
    },
    limit: {
      context: m.context ?? null,
      input: m.inputLimit ?? null,
      output: m.outputLimit ?? null,
    },
    cost: m.cost ?? { input: null, output: null },
    knowledge: m.knowledge ?? null,
    release_date: m.releaseDate ?? null,
    last_updated: m.lastUpdated ?? null,
    primary_provider: m.primaryProvider,
    providers: m.providers ?? [],
    offering_count: m.offeringCount ?? (offerings[m.id]?.length || 0),
    lowest_input_price: m.lowestInput ?? null,
    benchmarks: {
      intelligence: m.intelligence ?? null,
      coding: m.coding ?? null,
      agentic: m.agentic ?? null,
      arena_elo: m.arenaElo ?? null,
    },
    logo_url: `${SITE_URL}/logos/${encodeURIComponent(m.lab)}.svg`,
    lab_logo_url: `${SITE_URL}/logos/labs/${encodeURIComponent(m.lab)}.svg`,
    svg_url: `${SITE_URL}/oneatlas/svg/${encodeURIComponent(m.lab)}.svg`,
    url: `${SITE_URL}/models/${m.id}/`,
  };
  modelsMap[m.id] = entry;
  return entry;
});

const generatedAt = catalog.generatedAt || new Date().toISOString();

fs.writeFileSync(
  path.join(PUBLIC_DIR, "api.json"),
  JSON.stringify({
    version: "1.0",
    generatedAt,
    total_models: modelsList.length,
    total_providers: providersList.length,
    total_labs: catalog.labs.length,
    providers: providersMap,
    models: modelsMap,
  })
);

fs.writeFileSync(
  path.join(PUBLIC_DIR, "models.json"),
  JSON.stringify({
    version: "1.0",
    generatedAt,
    total: modelsList.length,
    data: modelsList,
  })
);

fs.writeFileSync(
  path.join(PUBLIC_DIR, "providers.json"),
  JSON.stringify({
    version: "1.0",
    generatedAt,
    total: providersList.length,
    data: providersList,
  })
);

fs.writeFileSync(
  path.join(PUBLIC_DIR, "catalog.json"),
  JSON.stringify({
    version: "1.0",
    generatedAt,
    labs: catalog.labs,
    providers: providersMap,
    models: modelsMap,
  })
);

fs.writeFileSync(
  path.join(PUBLIC_DIR, "index.json"),
  JSON.stringify({
    version: "1.0",
    generatedAt,
    model_count: modelsList.length,
    lab_count: catalog.labs.length,
    provider_count: providersList.length,
    endpoints: {
      api: `${SITE_URL}/api.json`,
      models: `${SITE_URL}/models.json`,
      catalog: `${SITE_URL}/catalog.json`,
      providers: `${SITE_URL}/providers.json`,
      logos: `${SITE_URL}/logos/{provider}.svg`,
      lab_logos: `${SITE_URL}/logos/labs/{lab}.svg`,
      svg: `${SITE_URL}/oneatlas/svg/{id}.svg`,
    },
  })
);

console.log(
  `Built API JSONs: ${modelsList.length} models, ${providersList.length} providers, ${catalog.labs.length} labs`
);
