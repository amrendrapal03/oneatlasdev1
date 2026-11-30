#!/usr/bin/env node
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { neon } from "@neondatabase/serverless";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

// Load .env.local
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
if (!DATABASE_URL) {
  console.error("❌ DATABASE_URL is not set.");
  process.exit(1);
}

const sql = neon(DATABASE_URL);

let passed = 0;
let failed = 0;

function assert(condition, testName, extra = "") {
  if (condition) {
    console.log(`  ✅ PASS: ${testName} ${extra}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${testName} ${extra}`);
    failed++;
  }
}

async function testBackend() {
  console.log("🧪 Starting Backend & Neon DB Verification Tests...\n");

  // Test 1: Connectivity & Latency
  console.log("Test Suite 1: Neon DB Connection & Ping");
  const pingStart = Date.now();
  const ping = await sql`SELECT 1 as connected, current_database() as db, version() as ver;`;
  const latency = Date.now() - pingStart;
  assert(ping && ping[0]?.connected === 1, "Database ping responds", `(${latency}ms latency)`);
  assert(ping[0]?.db === "neondb", "Connected to expected database", `(DB: ${ping[0]?.db})`);

  // Test 2: Schema Integrity & Table Counts
  console.log("\nTest Suite 2: Table Integrity & Seed Counts");
  const counts = await sql`
    SELECT
      (SELECT COUNT(*) FROM oneatlas.labs)::int as labs,
      (SELECT COUNT(*) FROM oneatlas.providers)::int as providers,
      (SELECT COUNT(*) FROM oneatlas.models)::int as models,
      (SELECT COUNT(*) FROM oneatlas.offerings)::int as offerings;
  `;
  const c = counts[0];
  assert(c.labs >= 78, "Labs table populated", `(count: ${c.labs})`);
  assert(c.providers >= 220, "Providers table populated", `(count: ${c.providers})`);
  assert(c.models >= 1100, "Models table populated", `(count: ${c.models})`);
  assert(c.offerings >= 1000, "Offerings table populated", `(count: ${c.offerings})`);

  // Test 3: Search & Filter Performance
  console.log("\nTest Suite 3: Query & Indexing Performance");
  const searchStart = Date.now();
  const searchResults = await sql`
    SELECT id, name, lab, type, arena_elo
    FROM oneatlas.models
    WHERE lab = 'openai' OR LOWER(name) LIKE '%gpt-4%'
    ORDER BY arena_elo DESC NULLS LAST
    LIMIT 10;
  `;
  const searchTime = Date.now() - searchStart;
  assert(searchResults.length > 0, "Query for 'openai' / 'gpt-4' returned results", `(${searchResults.length} rows, ${searchTime}ms)`);
  assert(searchTime < 1000, "Indexed query executes in under 1s", `(${searchTime}ms)`);

  // Test 4: Upsert Idempotency
  console.log("\nTest Suite 4: Upsert Capability");
  const testModelId = "test-lab/test-model-v1";
  await sql`
    INSERT INTO oneatlas.models (id, name, lab, type, primary_provider, intelligence, arena_elo, updated_at)
    VALUES (${testModelId}, 'Test Model V1', 'test-lab', 'chat', 'test-lab', 85, 1250, now())
    ON CONFLICT (id) DO UPDATE SET
      name = EXCLUDED.name,
      arena_elo = EXCLUDED.arena_elo,
      updated_at = now();
  `;
  const upserted = await sql`SELECT id, name, arena_elo FROM oneatlas.models WHERE id = ${testModelId};`;
  assert(upserted.length === 1 && upserted[0]?.name === "Test Model V1", "Model upsert succeeded");

  // Clean up test row
  await sql`DELETE FROM oneatlas.models WHERE id = ${testModelId};`;
  const cleaned = await sql`SELECT COUNT(*)::int as count FROM oneatlas.models WHERE id = ${testModelId};`;
  assert(cleaned[0]?.count === 0, "Test model cleanup verified");

  // Summary
  console.log(`\n================================`);
  console.log(`Test Results: ${passed} Passed, ${failed} Failed`);
  console.log(`================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

testBackend().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});

