#!/usr/bin/env node
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { neon } from "@neondatabase/serverless";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

// Load .env.local if present
const envPath = path.join(ROOT, ".env.local");
if (existsSync(envPath)) {
  const content = readFileSync(envPath, "utf8");
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx !== -1) {
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      process.env[key] = val;
    }
  }
}

const DATABASE_URL = process.env.DATABASE_URL;
const SCHEMA = "oneatlas";

if (!DATABASE_URL) {
  console.error("ERROR: DATABASE_URL is not set.");
  process.exit(1);
}

const sql = neon(DATABASE_URL);

async function runMigration() {
  console.log(`\n🚀 Setting up database schema "${SCHEMA}" in Neon PostgreSQL...`);

  await sql`CREATE SCHEMA IF NOT EXISTS oneatlas;`;

  // 1. Labs Table
  await sql`
    CREATE TABLE IF NOT EXISTS oneatlas.labs (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      logo BOOLEAN NOT NULL DEFAULT false,
      model_count INTEGER NOT NULL DEFAULT 0,
      open_count INTEGER NOT NULL DEFAULT 0,
      provider_count INTEGER NOT NULL DEFAULT 0,
      latest TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `;

  // 2. Providers Table
  await sql`
    CREATE TABLE IF NOT EXISTS oneatlas.providers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      doc TEXT,
      npm TEXT,
      env TEXT[] DEFAULT '{}',
      api TEXT,
      logo BOOLEAN NOT NULL DEFAULT false,
      model_count INTEGER NOT NULL DEFAULT 0,
      lab_count INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `;

  // 3. Models Table
  await sql`
    CREATE TABLE IF NOT EXISTS oneatlas.models (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      lab TEXT NOT NULL,
      family TEXT,
      description TEXT,
      type TEXT NOT NULL,
      status TEXT,
      attachment BOOLEAN,
      reasoning BOOLEAN,
      reasoning_options TEXT[] DEFAULT '{}',
      tool_call BOOLEAN,
      structured_output BOOLEAN,
      temperature BOOLEAN,
      interleaved TEXT,
      open_weights BOOLEAN,
      input TEXT[] DEFAULT '{}',
      output TEXT[] DEFAULT '{}',
      context INTEGER,
      input_limit INTEGER,
      output_limit INTEGER,
      cost JSONB,
      over200k JSONB,
      tiers JSONB,
      modes JSONB,
      knowledge TEXT,
      release_date TEXT,
      last_updated TEXT,
      primary_provider TEXT NOT NULL,
      providers TEXT[] DEFAULT '{}',
      offering_count INTEGER NOT NULL DEFAULT 0,
      lowest_input NUMERIC,
      intelligence NUMERIC,
      coding NUMERIC,
      agentic NUMERIC,
      arena_elo NUMERIC,
      metadata JSONB,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `;

  await sql`ALTER TABLE oneatlas.models ADD COLUMN IF NOT EXISTS metadata JSONB;`;
  await sql`ALTER TABLE oneatlas.models DROP COLUMN IF EXISTS openrouter;`;

  // 4. Offerings Table
  await sql`
    CREATE TABLE IF NOT EXISTS oneatlas.offerings (
      id TEXT PRIMARY KEY,
      provider_id TEXT NOT NULL,
      model_id TEXT NOT NULL,
      family TEXT,
      type TEXT NOT NULL,
      status TEXT,
      context INTEGER,
      cost JSONB,
      raw JSONB,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `;

  // Optimized indexes
  console.log("⚡ Creating high-performance indexes...");
  await sql`CREATE INDEX IF NOT EXISTS idx_models_lab ON oneatlas.models(lab);`;
  await sql`CREATE INDEX IF NOT EXISTS idx_models_primary_provider ON oneatlas.models(primary_provider);`;
  await sql`CREATE INDEX IF NOT EXISTS idx_models_type ON oneatlas.models(type);`;
  await sql`CREATE INDEX IF NOT EXISTS idx_models_arena_elo ON oneatlas.models(arena_elo DESC NULLS LAST);`;
  await sql`CREATE INDEX IF NOT EXISTS idx_models_intelligence ON oneatlas.models(intelligence DESC NULLS LAST);`;
  await sql`CREATE INDEX IF NOT EXISTS idx_models_coding ON oneatlas.models(coding DESC NULLS LAST);`;
  await sql`CREATE INDEX IF NOT EXISTS idx_models_agentic ON oneatlas.models(agentic DESC NULLS LAST);`;
  await sql`CREATE INDEX IF NOT EXISTS idx_models_release_date ON oneatlas.models(release_date DESC NULLS LAST);`;
  await sql`CREATE INDEX IF NOT EXISTS idx_offerings_model_id ON oneatlas.offerings(model_id);`;
  await sql`CREATE INDEX IF NOT EXISTS idx_offerings_provider_id ON oneatlas.offerings(provider_id);`;

  console.log("✅ Schema and indexes verified!");
}

async function seedData() {
  console.log("\n🌱 Fast bulk seeding catalog data into Neon PostgreSQL...");

  const catalogFile = path.join(ROOT, "data", "catalog.json");
  const offeringsFile = path.join(ROOT, "data", "offerings.json");

  if (!existsSync(catalogFile)) {
    console.error("catalog.json not found!");
    return;
  }

  const catalog = JSON.parse(readFileSync(catalogFile, "utf8"));
  const offeringsMap = existsSync(offeringsFile) ? JSON.parse(readFileSync(offeringsFile, "utf8")) : {};

  // 1. Bulk Seed Labs
  console.log(`Bulk inserting ${catalog.labs.length} labs...`);
  await sql`
    INSERT INTO oneatlas.labs (id, name, logo, model_count, open_count, provider_count, latest, updated_at)
    SELECT
      elem->>'id',
      elem->>'name',
      COALESCE((elem->>'logo')::boolean, false),
      COALESCE((elem->>'modelCount')::int, 0),
      COALESCE((elem->>'openCount')::int, 0),
      COALESCE((elem->>'providerCount')::int, 0),
      elem->>'latest',
      now()
    FROM jsonb_array_elements(${JSON.stringify(catalog.labs)}::jsonb) AS elem
    ON CONFLICT (id) DO UPDATE SET
      name = EXCLUDED.name,
      logo = EXCLUDED.logo,
      model_count = EXCLUDED.model_count,
      open_count = EXCLUDED.open_count,
      provider_count = EXCLUDED.provider_count,
      latest = EXCLUDED.latest,
      updated_at = now();
  `;
  console.log(`✅ ${catalog.labs.length} labs inserted!`);

  // 2. Bulk Seed Providers
  console.log(`Bulk inserting ${catalog.providers.length} providers...`);
  await sql`
    INSERT INTO oneatlas.providers (id, name, doc, npm, env, api, logo, model_count, lab_count, updated_at)
    SELECT
      elem->>'id',
      elem->>'name',
      elem->>'doc',
      elem->>'npm',
      ARRAY(SELECT jsonb_array_elements_text(COALESCE(elem->'env', '[]'::jsonb))),
      elem->>'api',
      COALESCE((elem->>'logo')::boolean, false),
      COALESCE((elem->>'modelCount')::int, 0),
      COALESCE((elem->>'labCount')::int, 0),
      now()
    FROM jsonb_array_elements(${JSON.stringify(catalog.providers)}::jsonb) AS elem
    ON CONFLICT (id) DO UPDATE SET
      name = EXCLUDED.name,
      doc = EXCLUDED.doc,
      npm = EXCLUDED.npm,
      env = EXCLUDED.env,
      api = EXCLUDED.api,
      logo = EXCLUDED.logo,
      model_count = EXCLUDED.model_count,
      lab_count = EXCLUDED.lab_count,
      updated_at = now();
  `;
  console.log(`✅ ${catalog.providers.length} providers inserted!`);

  // 3. Bulk Seed Models in chunks of 250
  console.log(`Bulk inserting ${catalog.models.length} models...`);
  const CHUNK_SIZE = 250;
  for (let i = 0; i < catalog.models.length; i += CHUNK_SIZE) {
    const chunk = catalog.models.slice(i, i + CHUNK_SIZE);
    await sql`
      INSERT INTO oneatlas.models (
        id, name, lab, family, description, type, status, attachment, reasoning,
        reasoning_options, tool_call, structured_output, temperature, interleaved,
        open_weights, input, output, context, input_limit, output_limit, cost,
        over200k, tiers, modes, knowledge, release_date, last_updated, primary_provider,
        providers, offering_count, lowest_input, intelligence, coding, agentic, arena_elo, metadata, updated_at
      )
      SELECT
        elem->>'id',
        elem->>'name',
        elem->>'lab',
        elem->>'family',
        elem->>'description',
        elem->>'type',
        elem->>'status',
        (elem->>'attachment')::boolean,
        (elem->>'reasoning')::boolean,
        ARRAY(SELECT jsonb_array_elements_text(COALESCE(elem->'reasoningOptions', '[]'::jsonb))),
        (elem->>'toolCall')::boolean,
        (elem->>'structuredOutput')::boolean,
        (elem->>'temperature')::boolean,
        elem->>'interleaved',
        (elem->>'openWeights')::boolean,
        ARRAY(SELECT jsonb_array_elements_text(COALESCE(elem->'input', '[]'::jsonb))),
        ARRAY(SELECT jsonb_array_elements_text(COALESCE(elem->'output', '[]'::jsonb))),
        (elem->>'context')::int,
        (elem->>'inputLimit')::int,
        (elem->>'outputLimit')::int,
        elem->'cost',
        elem->'over200k',
        elem->'tiers',
        elem->'modes',
        elem->>'knowledge',
        elem->>'releaseDate',
        elem->>'lastUpdated',
        COALESCE(elem->>'primaryProvider', 'unknown'),
        ARRAY(SELECT jsonb_array_elements_text(COALESCE(elem->'providers', '[]'::jsonb))),
        COALESCE((elem->>'offeringCount')::int, 0),
        (elem->>'lowestInput')::numeric,
        (elem->>'intelligence')::numeric,
        (elem->>'coding')::numeric,
        (elem->>'agentic')::numeric,
        (elem->>'arenaElo')::numeric,
        elem->'metadata',
        now()
      FROM jsonb_array_elements(${JSON.stringify(chunk)}::jsonb) AS elem
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        lab = EXCLUDED.lab,
        family = EXCLUDED.family,
        description = EXCLUDED.description,
        type = EXCLUDED.type,
        status = EXCLUDED.status,
        attachment = EXCLUDED.attachment,
        reasoning = EXCLUDED.reasoning,
        reasoning_options = EXCLUDED.reasoning_options,
        tool_call = EXCLUDED.tool_call,
        structured_output = EXCLUDED.structured_output,
        temperature = EXCLUDED.temperature,
        interleaved = EXCLUDED.interleaved,
        open_weights = EXCLUDED.open_weights,
        input = EXCLUDED.input,
        output = EXCLUDED.output,
        context = EXCLUDED.context,
        input_limit = EXCLUDED.input_limit,
        output_limit = EXCLUDED.output_limit,
        cost = EXCLUDED.cost,
        over200k = EXCLUDED.over200k,
        tiers = EXCLUDED.tiers,
        modes = EXCLUDED.modes,
        knowledge = EXCLUDED.knowledge,
        release_date = EXCLUDED.release_date,
        last_updated = EXCLUDED.last_updated,
        primary_provider = EXCLUDED.primary_provider,
        providers = EXCLUDED.providers,
        offering_count = EXCLUDED.offering_count,
        lowest_input = EXCLUDED.lowest_input,
        intelligence = EXCLUDED.intelligence,
        coding = EXCLUDED.coding,
        agentic = EXCLUDED.agentic,
        arena_elo = EXCLUDED.arena_elo,
        metadata = EXCLUDED.metadata,
        updated_at = now();
    `;
    console.log(`  Seeded ${Math.min(i + CHUNK_SIZE, catalog.models.length)}/${catalog.models.length} models`);
  }
  console.log(`✅ All ${catalog.models.length} models bulk inserted!`);

  // 4. Bulk Seed Offerings
  console.log("Bulk inserting model offerings...");
  const offeringMap = new Map();
  for (const [modelId, offerings] of Object.entries(offeringsMap)) {
    for (const off of offerings) {
      const offId = `${off.providerId}::${modelId}`;
      if (!offeringMap.has(offId)) {
        offeringMap.set(offId, {
          id: offId,
          providerId: off.providerId,
          modelId,
          family: off.family || null,
          type: off.type,
          status: off.status || null,
          context: off.context || null,
          cost: off.cost || null,
          raw: off,
        });
      }
    }
  }

  const allOfferings = Array.from(offeringMap.values());
  const OFF_CHUNK_SIZE = 1000;
  for (let i = 0; i < allOfferings.length; i += OFF_CHUNK_SIZE) {
    const chunk = allOfferings.slice(i, i + OFF_CHUNK_SIZE);
    await sql`
      INSERT INTO oneatlas.offerings (id, provider_id, model_id, family, type, status, context, cost, raw)
      SELECT
        elem->>'id',
        elem->>'providerId',
        elem->>'modelId',
        elem->>'family',
        elem->>'type',
        elem->>'status',
        (elem->>'context')::int,
        elem->'cost',
        elem->'raw'
      FROM jsonb_array_elements(${JSON.stringify(chunk)}::jsonb) AS elem
      ON CONFLICT (id) DO UPDATE SET
        family = EXCLUDED.family,
        type = EXCLUDED.type,
        status = EXCLUDED.status,
        context = EXCLUDED.context,
        cost = EXCLUDED.cost,
        raw = EXCLUDED.raw;
    `;
    console.log(`  Seeded ${Math.min(i + OFF_CHUNK_SIZE, allOfferings.length)}/${allOfferings.length} offerings`);
  }
  console.log(`✅ All ${allOfferings.length} model offerings bulk inserted!`);
}

async function main() {
  const startTime = Date.now();
  try {
    await runMigration();
    await seedData();
    console.log(`\n🎉 Neon database setup & seed completed in ${((Date.now() - startTime) / 1000).toFixed(1)}s!`);
  } catch (error) {
    console.error("❌ Migration/seed failed:", error);
    process.exit(1);
  }
}

main();
