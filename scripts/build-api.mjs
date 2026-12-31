#!/usr/bin/env node
/**
 * Generates OneAtlas v1 JSON API artifacts in public/v1/:
 *   - public/v1/manifest.json   (catalog counts & endpoints)
 *   - public/v1/models.json     (5,358 unique models array)
 *   - public/v1/providers.json  (470 providers array)
 *   - public/v1/directory.json  (keyed directory map for fast lookups)
 *   - public/v1/pricing.json    (flat per-token pricing export)
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const CATALOG_PATH = path.join(ROOT, "data", "catalog.json");
const OFFERINGS_PATH = path.join(ROOT, "data", "offerings.json");
const PUBLIC_DIR = path.join(ROOT, "public");
const V1_DIR = path.join(PUBLIC_DIR, "v1");
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://oneatlas.dev").replace(/\/+$/, "");

fs.mkdirSync(V1_DIR, { recursive: true });

// Remove legacy root-level JSON files if present
for (const legacy of ["api.json", "models.json", "catalog.json", "providers.json", "index.json"]) {
  const p = path.join(PUBLIC_DIR, legacy);
  if (fs.existsSync(p)) fs.unlinkSync(p);
}
const legacyIntegrations = path.join(PUBLIC_DIR, "integrations");
if (fs.existsSync(legacyIntegrations)) fs.rmSync(legacyIntegrations, { recursive: true, force: true });

const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, "utf8"));
const offerings = JSON.parse(fs.readFileSync(OFFERINGS_PATH, "utf8"));

const providersMap = {};
const providersList = catalog.providers.map((p) => {
  const entry = {
    id: p.id,
    name: p.name,
    doc: p.doc ?? null,
    env: p.env ?? [],
    api: p.api ?? null,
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
      ...(m.metadata?.domains ? m.metadata.domains : {}),
    },
    svg_url: `${SITE_URL}/oneatlas/svg/${encodeURIComponent(m.lab)}.svg`,
    url: `${SITE_URL}/models/${m.id}/`,
  };
  modelsMap[m.id] = entry;
  return entry;
});

const generatedAt = catalog.generatedAt || new Date().toISOString();

fs.writeFileSync(
  path.join(V1_DIR, "models.json"),
  JSON.stringify({ version: "1.0", generatedAt, total: modelsList.length, data: modelsList })
);

fs.writeFileSync(
  path.join(V1_DIR, "providers.json"),
  JSON.stringify({ version: "1.0", generatedAt, total: providersList.length, data: providersList })
);

fs.writeFileSync(
  path.join(V1_DIR, "directory.json"),
  JSON.stringify({
    version: "1.0",
    generatedAt,
    total_models: modelsList.length,
    total_providers: providersList.length,
    total_labs: catalog.labs.length,
    labs: catalog.labs,
    providers: providersMap,
    models: modelsMap,
  })
);

const pricingExport = {};
for (const m of catalog.models) {
  pricingExport[m.id] = {
    max_tokens: m.outputLimit ?? m.context ?? 8192,
    max_input_tokens: m.inputLimit ?? m.context ?? 128000,
    max_output_tokens: m.outputLimit ?? 8192,
    input_cost_per_token: m.cost?.input != null ? m.cost.input / 1_000_000 : 0,
    output_cost_per_token: m.cost?.output != null ? m.cost.output / 1_000_000 : 0,
    provider: m.primaryProvider || m.lab,
    mode: m.type === "text" ? "chat" : m.type,
    supports_function_calling: Boolean(m.toolCall),
    supports_reasoning: Boolean(m.reasoning),
    supports_vision: (m.input || []).includes("image"),
    supports_response_schema: Boolean(m.structuredOutput),
  };
}
fs.writeFileSync(path.join(V1_DIR, "pricing.json"), JSON.stringify(pricingExport));

const changelogPath = path.join(ROOT, "data", "changelog.json");
const changelogEntries = fs.existsSync(changelogPath)
  ? JSON.parse(fs.readFileSync(changelogPath, "utf8"))
  : [];

fs.writeFileSync(
  path.join(V1_DIR, "changelog.json"),
  JSON.stringify({ version: "1.0", generatedAt, total: changelogEntries.length, data: changelogEntries }, null, 2)
);

const escapeXml = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");

const rssItems = changelogEntries
  .slice(0, 50)
  .map(
    (entry) => `    <item>
      <title>${escapeXml(`${entry.modelName} — ${entry.summary}`)}</title>
      <link>${SITE_URL}/models/${escapeXml(entry.modelId)}</link>
      <guid isPermaLink="false">${escapeXml(entry.id)}</guid>
      <pubDate>${new Date(`${entry.date}T00:00:00Z`).toUTCString()}</pubDate>
      <description>${escapeXml(entry.summary)}</description>
    </item>`
  )
  .join("\n");

const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>OneAtlas Model Changelog</title>
    <link>${SITE_URL}/changelog</link>
    <description>New AI model releases, price changes, context updates, and deprecations tracked by OneAtlas.</description>
    <language>en-us</language>
    <lastBuildDate>${new Date(generatedAt).toUTCString()}</lastBuildDate>
    <atom:link href="${SITE_URL}/changelog.xml" rel="self" type="application/rss+xml" />
${rssItems}
  </channel>
</rss>
`;
fs.writeFileSync(path.join(ROOT, "public", "changelog.xml"), rssXml);

fs.writeFileSync(
  path.join(V1_DIR, "manifest.json"),
  JSON.stringify({
    version: "1.0",
    generatedAt,
    model_count: modelsList.length,
    lab_count: catalog.labs.length,
    provider_count: providersList.length,
    endpoints: {
      manifest: `${SITE_URL}/v1/manifest.json`,
      models: `${SITE_URL}/v1/models.json`,
      providers: `${SITE_URL}/v1/providers.json`,
      directory: `${SITE_URL}/v1/directory.json`,
      pricing: `${SITE_URL}/v1/pricing.json`,
      changelog: `${SITE_URL}/v1/changelog.json`,
      rss: `${SITE_URL}/changelog.xml`,
      svg: `${SITE_URL}/oneatlas/svg/{id}.svg`,
    },
  })
);

console.log(`Built OneAtlas v1 API: ${modelsList.length} models, ${providersList.length} providers, ${catalog.labs.length} labs`);
