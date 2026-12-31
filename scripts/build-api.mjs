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
      integrations: {
        opencode: `${SITE_URL}/integrations/opencode.json`,
        litellm: `${SITE_URL}/integrations/litellm.json`,
      },
    },
  })
);

// Generate Tool Integrations in public/integrations/
const INTEGRATIONS_DIR = path.join(PUBLIC_DIR, "integrations");
fs.mkdirSync(INTEGRATIONS_DIR, { recursive: true });

// 1. OpenCode / models.dev compatible provider-keyed catalog
const opencodeCatalog = {};
for (const p of catalog.providers) {
  opencodeCatalog[p.id] = {
    id: p.id,
    name: p.name,
    npm: p.npm ?? "@ai-sdk/openai-compatible",
    env: p.env ?? [],
    doc: p.doc ?? null,
    ...(p.api ? { api: p.api } : {}),
    models: {},
  };
}

for (const m of catalog.models) {
  const offs = offerings[m.id] || [];
  for (const off of offs) {
    const prov = opencodeCatalog[off.providerId];
    if (!prov) continue;
    prov.models[off.modelId] = {
      id: off.modelId,
      canonical_model_id: m.id,
      name: m.name,
      family: off.family ?? m.family ?? undefined,
      attachment: Boolean(off.attachment),
      reasoning: Boolean(off.reasoning),
      tool_call: Boolean(off.toolCall),
      structured_output: off.structuredOutput ?? undefined,
      temperature: off.temperature ?? undefined,
      open_weights: Boolean(off.openWeights),
      knowledge: off.knowledge ?? undefined,
      release_date: off.releaseDate ?? m.releaseDate ?? "2026-01-01",
      last_updated: off.lastUpdated ?? m.lastUpdated ?? "2026-01-01",
      cost: {
        input: off.cost?.input ?? 0,
        output: off.cost?.output ?? 0,
        ...(off.cost?.reasoning != null ? { reasoning: off.cost.reasoning } : {}),
        ...(off.cost?.cacheRead != null ? { cache_read: off.cost.cacheRead } : {}),
        ...(off.cost?.cacheWrite != null ? { cache_write: off.cost.cacheWrite } : {}),
      },
      limit: {
        context: off.context ?? m.context ?? 128000,
        input: off.inputLimit ?? m.inputLimit ?? undefined,
        output: off.outputLimit ?? m.outputLimit ?? 8192,
      },
      modalities: {
        input: off.input ?? m.input ?? ["text"],
        output: off.output ?? m.output ?? ["text"],
      },
      ...(off.status ? { status: off.status } : {}),
    };
  }
}

fs.writeFileSync(path.join(INTEGRATIONS_DIR, "opencode.json"), JSON.stringify(opencodeCatalog));

// 2. LiteLLM compatible model_prices_and_context_window.json
const litellmCatalog = {};
for (const m of catalog.models) {
  litellmCatalog[m.id] = {
    max_tokens: m.outputLimit ?? m.context ?? 8192,
    max_input_tokens: m.inputLimit ?? m.context ?? 128000,
    max_output_tokens: m.outputLimit ?? 8192,
    input_cost_per_token: m.cost?.input != null ? m.cost.input / 1_000_000 : 0,
    output_cost_per_token: m.cost?.output != null ? m.cost.output / 1_000_000 : 0,
    litellm_provider: m.primaryProvider || m.lab,
    mode: m.type === "text" ? "chat" : m.type,
    supports_function_calling: Boolean(m.toolCall),
    supports_reasoning: Boolean(m.reasoning),
    supports_vision: (m.input || []).includes("image"),
    supports_response_schema: Boolean(m.structuredOutput),
  };
}

fs.writeFileSync(path.join(INTEGRATIONS_DIR, "litellm.json"), JSON.stringify(litellmCatalog));

console.log(
  `Built API JSONs: ${modelsList.length} models, ${providersList.length} providers, ${catalog.labs.length} labs`
);
