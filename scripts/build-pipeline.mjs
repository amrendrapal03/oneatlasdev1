#!/usr/bin/env node
/**
 * OneAtlas First-Party Data Pipeline
 *
 * Fetches model listings directly from first-party lab APIs and public
 * open-weights registries (no third-party aggregator portals).
 *
 * Usage:
 *   node scripts/build-pipeline.mjs            # Update data/catalog.json
 *   node scripts/build-pipeline.mjs --dry-run  # Preview changes without writing
 *
 * Optional environment variables (.env.local):
 *   OPENAI_API_KEY, ANTHROPIC_API_KEY, GEMINI_API_KEY,
 *   MISTRAL_API_KEY, XAI_API_KEY, DEEPSEEK_API_KEY,
 *   GROQ_API_KEY, TOGETHER_API_KEY
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CATALOG_PATH = path.join(ROOT, "data", "catalog.json");
const CHANGELOG_PATH = path.join(ROOT, "data", "changelog.json");
const isDryRun = process.argv.includes("--dry-run");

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
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

async function fetchJson(url, headers = {}) {
  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new Error(`${url} -> HTTP ${res.status}`);
  }
  return res.json();
}

function makeDefaultModel({ id, name, lab, primaryProvider, openWeights = false, releaseDate = null, description = null, context = null, outputLimit = null, huggingFace = null, costInput = null, costOutput = null }) {
  return {
    id,
    name,
    lab,
    family: null,
    description,
    type: "chat",
    status: null,
    attachment: false,
    reasoning: false,
    reasoningOptions: [],
    toolCall: true,
    structuredOutput: false,
    temperature: true,
    interleaved: null,
    openWeights,
    input: ["text"],
    output: ["text"],
    context,
    inputLimit: null,
    outputLimit,
    cost: {
      input: costInput,
      output: costOutput,
      reasoning: null,
      cacheRead: null,
      cacheWrite: null,
      inputAudio: null,
      outputAudio: null,
    },
    over200k: null,
    tiers: [],
    modes: [],
    knowledge: null,
    releaseDate,
    lastUpdated: new Date().toISOString().slice(0, 10),
    primaryProvider,
    providers: [primaryProvider],
    offeringCount: 1,
    lowestInput: null,
    intelligence: null,
    coding: null,
    agentic: null,
    arenaElo: null,
    metadata: huggingFace
      ? {
          id,
          name,
          description,
          created: releaseDate,
          tokenizer: null,
          instructType: null,
          modality: "text->text",
          supportedParameters: [],
          moderated: null,
          maxCompletion: outputLimit,
          contextLength: context,
          huggingFace,
          expiration: null,
          pricing: {
            prompt: null,
            completion: null,
            cacheRead: null,
            cacheWrite: null,
            reasoning: null,
            image: null,
            audio: null,
            webSearch: null,
          },
          aa: null,
          arena: [],
        }
      : null,
  };
}

/**
 * First-party lab & provider connectors.
 * Each connector returns normalized model stubs from official endpoints.
 */
const CONNECTORS = [
  {
    name: "OpenAI",
    envKey: "OPENAI_API_KEY",
    async fetch() {
      const json = await fetchJson("https://api.openai.com/v1/models", {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      });
      return (json.data || []).map((m) =>
        makeDefaultModel({
          id: `openai/${m.id}`,
          name: m.id,
          lab: "openai",
          primaryProvider: "openai",
          releaseDate: m.created ? new Date(m.created * 1000).toISOString().slice(0, 10) : null,
        })
      );
    },
  },
  {
    name: "Anthropic",
    envKey: "ANTHROPIC_API_KEY",
    async fetch() {
      const json = await fetchJson("https://api.anthropic.com/v1/models", {
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      });
      return (json.data || []).map((m) =>
        makeDefaultModel({
          id: `anthropic/${m.id}`,
          name: m.display_name || m.id,
          lab: "anthropic",
          primaryProvider: "anthropic",
          releaseDate: m.created_at ? m.created_at.slice(0, 10) : null,
        })
      );
    },
  },
  {
    name: "Google Gemini",
    envKey: "GEMINI_API_KEY",
    async fetch() {
      const json = await fetchJson(`https://generativelanguage.googleapis.com/v1beta/models?key=${process.env.GEMINI_API_KEY}`);
      return (json.models || []).map((m) => {
        const shortId = (m.name || "").replace(/^models\//, "");
        return makeDefaultModel({
          id: `google/${shortId}`,
          name: m.displayName || shortId,
          lab: "google",
          primaryProvider: "google",
          description: m.description || null,
          context: m.inputTokenLimit || null,
          outputLimit: m.outputTokenLimit || null,
        });
      });
    },
  },
  {
    name: "Mistral",
    envKey: "MISTRAL_API_KEY",
    async fetch() {
      const json = await fetchJson("https://api.mistral.ai/v1/models", {
        Authorization: `Bearer ${process.env.MISTRAL_API_KEY}`,
      });
      return (json.data || []).map((m) =>
        makeDefaultModel({
          id: `mistral/${m.id}`,
          name: m.name || m.id,
          lab: "mistral",
          primaryProvider: "mistral",
          description: m.description || null,
          context: m.max_context_length || null,
        })
      );
    },
  },
  {
    name: "xAI",
    envKey: "XAI_API_KEY",
    async fetch() {
      const json = await fetchJson("https://api.x.ai/v1/models", {
        Authorization: `Bearer ${process.env.XAI_API_KEY}`,
      });
      return (json.data || []).map((m) =>
        makeDefaultModel({
          id: `xai/${m.id}`,
          name: m.id,
          lab: "xai",
          primaryProvider: "xai",
          releaseDate: m.created ? new Date(m.created * 1000).toISOString().slice(0, 10) : null,
        })
      );
    },
  },
  {
    name: "DeepSeek",
    envKey: "DEEPSEEK_API_KEY",
    async fetch() {
      const json = await fetchJson("https://api.deepseek.com/models", {
        Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
      });
      return (json.data || []).map((m) =>
        makeDefaultModel({
          id: `deepseek/${m.id}`,
          name: m.id,
          lab: "deepseek",
          primaryProvider: "deepseek",
          openWeights: true,
        })
      );
    },
  },
  {
    name: "Groq",
    envKey: "GROQ_API_KEY",
    async fetch() {
      const json = await fetchJson("https://api.groq.com/openai/v1/models", {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      });
      return (json.data || []).map((m) =>
        makeDefaultModel({
          id: m.id.includes("/") ? m.id : `groq/${m.id}`,
          name: m.id,
          lab: (m.owned_by || "groq").toLowerCase(),
          primaryProvider: "groq",
          context: m.context_window || null,
        })
      );
    },
  },
  {
    name: "Together AI",
    envKey: "TOGETHER_API_KEY",
    async fetch() {
      const json = await fetchJson("https://api.together.xyz/v1/models", {
        Authorization: `Bearer ${process.env.TOGETHER_API_KEY}`,
      });
      return (Array.isArray(json) ? json : json.data || []).map((m) =>
        makeDefaultModel({
          id: m.id,
          name: m.display_name || m.id,
          lab: (m.organization || m.id.split("/")[0] || "together").toLowerCase(),
          primaryProvider: "together",
          openWeights: true,
          context: m.context_length || null,
          costInput: typeof m.pricing?.input === "number" ? m.pricing.input : null,
          costOutput: typeof m.pricing?.output === "number" ? m.pricing.output : null,
        })
      );
    },
  },
  {
    name: "Hugging Face Hub (Public Open-Weights)",
    envKey: null,
    async fetch() {
      const models = await fetchJson(
        "https://huggingface.co/api/models?pipeline_tag=text-generation&sort=trendingScore&direction=-1&limit=25"
      );
      return (Array.isArray(models) ? models : []).map((m) => {
        const [org = "huggingface", slug = m.id] = (m.id || "").split("/");
        return makeDefaultModel({
          id: m.id,
          name: slug,
          lab: org.toLowerCase(),
          primaryProvider: "huggingface",
          openWeights: true,
          releaseDate: m.createdAt ? m.createdAt.slice(0, 10) : null,
          huggingFace: m.id,
        });
      });
    },
  },
];

function inheritFromClosestSibling(item, existingModels) {
  let best = null;
  let bestScore = 0;
  const target = item.id.toLowerCase();
  for (const candidate of existingModels) {
    if (candidate.lab !== item.lab) continue;
    const candId = candidate.id.toLowerCase();
    let prefix = 0;
    while (prefix < target.length && prefix < candId.length && target[prefix] === candId[prefix]) {
      prefix++;
    }
    if (prefix > bestScore) {
      bestScore = prefix;
      best = candidate;
    }
  }
  if (!best || bestScore < 6) return item;
  return {
    ...item,
    family: item.family ?? best.family,
    attachment: best.attachment ?? item.attachment,
    reasoning: best.reasoning ?? item.reasoning,
    reasoningOptions: best.reasoningOptions?.length ? best.reasoningOptions : item.reasoningOptions,
    toolCall: best.toolCall ?? item.toolCall,
    structuredOutput: best.structuredOutput ?? item.structuredOutput,
    input: best.input?.length ? best.input : item.input,
    output: best.output?.length ? best.output : item.output,
    context: item.context ?? best.context,
    outputLimit: item.outputLimit ?? best.outputLimit,
  };
}

async function syncAnthropicOfficialPricing(modelMap, changes, today) {
  try {
    const res = await fetch("https://docs.anthropic.com/en/docs/about-claude/pricing.md");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const md = await res.text();
    let updated = 0;

    const parseUsd = (cell) => {
      const m = cell.match(/\$(\d+(?:\.\d+)?)/);
      return m ? Number.parseFloat(m[1]) : null;
    };

    for (const line of md.split("\n")) {
      if (!line.startsWith("|")) continue;
      const cols = line.split("|").map((c) => c.trim()).filter(Boolean);
      if (cols.length < 6) continue;
      const rawName = cols[0];
      if (/^model$/i.test(rawName) || /^:?-+$/.test(rawName)) continue;
      if (/prompts over/i.test(rawName)) continue;

      const cleanName = rawName.replace(/\s*\([^)]*\)/g, "").trim().toLowerCase();
      const input = parseUsd(cols[1]);
      const cacheWrite = parseUsd(cols[2]);
      const cacheRead = parseUsd(cols[4]);
      const output = parseUsd(cols[5]);
      if (input == null || output == null) continue;

      const isRetired = /retired/i.test(rawName);
      for (const m of modelMap.values()) {
        if (m.lab !== "anthropic" || m.id.includes(":")) continue;
        if (m.name.toLowerCase() !== cleanName) continue;

        let changed = false;
        if (m.cost?.input !== input || m.cost?.output !== output) {
          if (m.cost?.input != null) {
            changes.push({
              id: `${today}-price-${m.id}`,
              date: today,
              type: "price_change",
              modelId: m.id,
              modelName: m.name,
              lab: m.lab,
              summary: "Official Anthropic pricing updated",
              before: `$${m.cost.input}/$${m.cost.output}`,
              after: `$${input}/$${output}`,
            });
          }
          m.cost = { ...m.cost, input, output, cacheRead: cacheRead ?? m.cost?.cacheRead ?? null, cacheWrite: cacheWrite ?? m.cost?.cacheWrite ?? null };
          changed = true;
        }
        if (isRetired && m.status !== "deprecated") {
          m.status = "deprecated";
          changes.push({
            id: `${today}-dep-${m.id}`,
            date: today,
            type: "deprecated",
            modelId: m.id,
            modelName: m.name,
            lab: m.lab,
            summary: "Marked retired in official Anthropic pricing docs",
            before: "active",
            after: "deprecated",
          });
          changed = true;
        }
        if (changed) {
          m.lastUpdated = today;
          updated++;
        }
      }
    }
    console.log(`✅ Anthropic Official Pricing Docs: synced (${updated} updated)`);
    return updated;
  } catch (err) {
    console.warn(`⚠️  Anthropic Official Pricing Docs failed: ${err instanceof Error ? err.message : String(err)}`);
    return 0;
  }
}

async function syncOpenLlmLeaderboard(modelMap) {
  try {
    const json = await fetchJson(
      "https://datasets-server.huggingface.co/rows?dataset=open-llm-leaderboard%2Fcontents&config=default&split=train&offset=0&length=100"
    );
    let enriched = 0;
    for (const entry of json.rows || []) {
      const row = entry.row;
      const hfId = typeof row?.fullname === "string" ? row.fullname : null;
      if (!hfId) continue;
      const m = modelMap.get(hfId) || modelMap.get(hfId.toLowerCase());
      if (!m) continue;
      m.metadata ??= {
        id: m.id,
        name: m.name,
        description: m.description,
        created: m.releaseDate,
        tokenizer: null,
        instructType: null,
        modality: null,
        supportedParameters: [],
        moderated: null,
        maxCompletion: m.outputLimit,
        contextLength: m.context,
        huggingFace: hfId,
        expiration: null,
        pricing: { prompt: null, completion: null, cacheRead: null, cacheWrite: null, reasoning: null, image: null, audio: null, webSearch: null },
        aa: null,
        arena: [],
        domains: {},
      };
      m.metadata.domains ??= {};
      let changed = false;
      const mapFields = [
        ["gpqa", row["GPQA"]],
        ["math", row["MATH Lvl 5"]],
        ["mmlu_pro", row["MMLU-PRO"]],
        ["ifeval", row["IFEval"]],
      ];
      for (const [k, v] of mapFields) {
        if (typeof v === "number" && m.metadata.domains[k] == null) {
          m.metadata.domains[k] = Number(v.toFixed(2));
          changed = true;
        }
      }
      if (changed) enriched++;
    }
    console.log(`✅ Hugging Face Open LLM Leaderboard: enriched ${enriched} models`);
    return enriched;
  } catch (err) {
    console.warn(`⚠️  Open LLM Leaderboard failed: ${err instanceof Error ? err.message : String(err)}`);
    return 0;
  }
}

async function syncSweBenchVerified(modelMap) {
  try {
    const json = await fetchJson(
      "https://raw.githubusercontent.com/SWE-bench/swe-bench.github.io/master/data/leaderboards.json"
    );
    const verified = (json.leaderboards || []).find((lb) => lb.name === "Verified");
    if (!verified) return 0;

    const bestByModel = new Map();
    for (const r of verified.results || []) {
      if (typeof r.resolved !== "number") continue;
      const key = String(r.model_display || r.name || "").trim().toLowerCase();
      if (!key) continue;
      const prev = bestByModel.get(key) ?? -1;
      if (r.resolved > prev) bestByModel.set(key, r.resolved);
    }

    let enriched = 0;
    for (const m of modelMap.values()) {
      if (m.id.includes(":")) continue;
      const score = bestByModel.get(m.name.toLowerCase());
      if (score == null) continue;
      m.metadata ??= {
        id: m.id,
        name: m.name,
        description: m.description,
        created: m.releaseDate,
        tokenizer: null,
        instructType: null,
        modality: null,
        supportedParameters: [],
        moderated: null,
        maxCompletion: m.outputLimit,
        contextLength: m.context,
        huggingFace: null,
        expiration: null,
        pricing: { prompt: null, completion: null, cacheRead: null, cacheWrite: null, reasoning: null, image: null, audio: null, webSearch: null },
        aa: null,
        arena: [],
        domains: {},
      };
      m.metadata.domains ??= {};
      const rounded = Number(score.toFixed(2));
      if (m.metadata.domains.swe_bench == null || rounded > m.metadata.domains.swe_bench) {
        m.metadata.domains.swe_bench = rounded;
        enriched++;
      }
    }
    console.log(`✅ SWE-bench Verified: synced (${enriched} models updated)`);
    return enriched;
  } catch (err) {
    console.warn(`⚠️  SWE-bench Verified failed: ${err instanceof Error ? err.message : String(err)}`);
    return 0;
  }
}

async function syncArtificialAnalysis(modelMap) {
  if (!process.env.ARTIFICIAL_ANALYSIS_API_KEY) {
    console.log("⏭️  Skipping Artificial Analysis (ARTIFICIAL_ANALYSIS_API_KEY not set)");
    return 0;
  }
  try {
    const json = await fetchJson("https://artificialanalysis.ai/api/v2/data/llms/models", {
      "x-api-key": process.env.ARTIFICIAL_ANALYSIS_API_KEY,
    });
    const rows = Array.isArray(json) ? json : json.data || [];
    const byName = new Map();
    for (const r of rows) {
      const name = String(r.name || "").trim().toLowerCase();
      if (name) byName.set(name, r);
    }
    let updated = 0;
    for (const m of modelMap.values()) {
      const r = byName.get(m.name.toLowerCase());
      if (!r?.evaluations) continue;
      const intel = r.evaluations.artificial_analysis_intelligence_index ?? null;
      const coding = r.evaluations.artificial_analysis_coding_index ?? null;
      const agentic = r.evaluations.artificial_analysis_agentic_index ?? null;
      if (intel != null || coding != null || agentic != null) {
        if (intel != null) m.intelligence = intel;
        if (coding != null) m.coding = coding;
        if (agentic != null) m.agentic = agentic;
        updated++;
      }
    }
    console.log(`✅ Artificial Analysis: synced (${updated} models updated)`);
    return updated;
  } catch (err) {
    console.warn(`⚠️  Artificial Analysis failed: ${err instanceof Error ? err.message : String(err)}`);
    return 0;
  }
}

async function runPipeline() {
  console.log(`\n🔄 Running OneAtlas first-party pipeline${isDryRun ? " (dry-run)" : ""}...\n`);

  const catalog = JSON.parse(readFileSync(CATALOG_PATH, "utf8"));
  const modelMap = new Map(catalog.models.map((m) => [m.id, m]));
  const labSet = new Set(catalog.labs.map((l) => l.id));
  const today = new Date().toISOString().slice(0, 10);
  const changes = [];

  let fetchedTotal = 0;
  let addedCount = 0;
  let updatedCount = 0;

  for (const connector of CONNECTORS) {
    if (connector.envKey && !process.env[connector.envKey]) {
      console.log(`⏭️  Skipping ${connector.name} (${connector.envKey} not set)`);
      continue;
    }

    try {
      const items = await connector.fetch();
      fetchedTotal += items.length;
      let localAdded = 0;
      let localUpdated = 0;

      for (const item of items) {
        if (!labSet.has(item.lab)) {
          continue; // Only attach to known labs unless explicitly added to labs registry
        }
        const existing = modelMap.get(item.id);
        if (!existing) {
          const enriched = inheritFromClosestSibling(item, catalog.models);
          modelMap.set(item.id, enriched);
          addedCount++;
          localAdded++;
          changes.push({
            id: `${today}-added-${enriched.id}`,
            date: today,
            type: "added",
            modelId: enriched.id,
            modelName: enriched.name,
            lab: enriched.lab,
            summary: `New model released via ${connector.name}`,
            before: null,
            after: enriched.context ? `${enriched.context.toLocaleString()} ctx` : "Added",
          });
        } else {
          let changed = false;
          if (!existing.providers.includes(item.primaryProvider)) {
            existing.providers.push(item.primaryProvider);
            existing.offeringCount = Math.max(existing.offeringCount, existing.providers.length);
            changed = true;
          }
          if (item.cost?.input != null && existing.cost?.input != null && item.cost.input !== existing.cost.input) {
            changes.push({
              id: `${today}-price-${item.id}`,
              date: today,
              type: "price_change",
              modelId: item.id,
              modelName: existing.name,
              lab: existing.lab,
              summary: `Official input price updated`,
              before: `$${existing.cost.input}/1M`,
              after: `$${item.cost.input}/1M`,
            });
            existing.cost.input = item.cost.input;
            if (item.cost.output != null) existing.cost.output = item.cost.output;
            changed = true;
          }
          if (item.context && existing.context !== item.context && !existing.context) {
            changes.push({
              id: `${today}-ctx-${item.id}`,
              date: today,
              type: "context_change",
              modelId: item.id,
              modelName: existing.name,
              lab: existing.lab,
              summary: `Context window updated to ${item.context.toLocaleString()} tokens`,
              before: existing.context ? `${existing.context.toLocaleString()}` : "—",
              after: `${item.context.toLocaleString()}`,
            });
            existing.context = item.context;
            changed = true;
          }
          if (!existing.context && item.context) {
            existing.context = item.context;
            changed = true;
          }
          if (!existing.outputLimit && item.outputLimit) {
            existing.outputLimit = item.outputLimit;
            changed = true;
          }
          if (item.status === "deprecated" && existing.status !== "deprecated") {
            changes.push({
              id: `${today}-dep-${item.id}`,
              date: today,
              type: "deprecated",
              modelId: item.id,
              modelName: existing.name,
              lab: existing.lab,
              summary: `Marked deprecated by ${connector.name}`,
              before: existing.status || "active",
              after: "deprecated",
            });
            existing.status = "deprecated";
            changed = true;
          }
          if (changed) {
            existing.lastUpdated = today;
            updatedCount++;
            localUpdated++;
          }
        }
      }

      console.log(`✅ ${connector.name}: fetched ${items.length} (+${localAdded} new, ${localUpdated} updated)`);
    } catch (err) {
      console.warn(`⚠️  ${connector.name} failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  updatedCount += await syncAnthropicOfficialPricing(modelMap, changes, today);
  updatedCount += await syncOpenLlmLeaderboard(modelMap);
  updatedCount += await syncSweBenchVerified(modelMap);
  updatedCount += await syncArtificialAnalysis(modelMap);

  catalog.models = [...modelMap.values()];
  catalog.generatedAt = new Date().toISOString();

  // Recompute lab counts
  for (const lab of catalog.labs) {
    const labModels = catalog.models.filter((m) => m.lab === lab.id);
    lab.modelCount = labModels.length;
    lab.openCount = labModels.filter((m) => m.openWeights).length;
  }

  console.log(`\n📊 Pipeline summary: ${fetchedTotal} fetched, +${addedCount} added, ${updatedCount} updated (total: ${catalog.models.length} models).`);

  if (!isDryRun) {
    writeFileSync(CATALOG_PATH, JSON.stringify(catalog));
    console.log(`💾 Wrote updated catalog to data/catalog.json (${catalog.generatedAt}).`);

    if (changes.length > 0) {
      const existingLog = existsSync(CHANGELOG_PATH)
        ? JSON.parse(readFileSync(CHANGELOG_PATH, "utf8"))
        : [];
      const seen = new Set(existingLog.map((e) => e.id));
      const fresh = changes.filter((c) => !seen.has(c.id));
      if (fresh.length > 0) {
        const merged = [...fresh, ...existingLog].slice(0, 200);
        writeFileSync(CHANGELOG_PATH, JSON.stringify(merged, null, 2) + "\n");
        console.log(`📝 Logged ${fresh.length} change(s) to data/changelog.json.`);
      }
    }
  } else {
    console.log("🧪 Dry-run complete — no files modified.");
  }
}

runPipeline().catch((err) => {
  console.error("Pipeline error:", err);
  process.exit(1);
});
