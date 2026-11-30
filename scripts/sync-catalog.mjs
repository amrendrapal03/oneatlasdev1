#!/usr/bin/env node
/**
 * Builds the OneAtlas catalog from models.dev and OpenRouter.
 *
 *   node --use-system-ca scripts/sync-catalog.mjs            fetch live sources
 *   node --use-system-ca scripts/sync-catalog.mjs --cache d  read modelsdev.json / openrouter.json from d
 *
 * Writes data/catalog.json, data/offerings.json, and public/logos/*.svg.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DATA = path.join(ROOT, "data");
const LOGOS = path.join(ROOT, "public", "logos");

const args = process.argv.slice(2);
const cacheDir = args.includes("--cache") ? args[args.indexOf("--cache") + 1] : null;
const skipLogos = args.includes("--skip-logos");

async function load(name, url) {
  if (cacheDir) return JSON.parse(await readFile(path.join(cacheDir, name), "utf8"));
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} → ${res.status}`);
  return res.json();
}

const modelsDev = await load("modelsdev.json", "https://models.dev/api.json");
const openRouter = (await load("openrouter.json", "https://openrouter.ai/api/v1/models")).data;

const SOURCE_MENTION = /openrouter|models\.dev/i;

/** Descriptions are shown as our own copy, so links and sentences naming the upstream sources are removed. */
function scrubText(text) {
  if (!text) return null;
  const unlinked = text.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/\[([^\]]+)\]\((https?:\/\/[^)]*)\)/g, (match, label, url) => (SOURCE_MENTION.test(url) ? label : match));
  const kept = unlinked
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => !SOURCE_MENTION.test(sentence))
    .join(" ")
    .trim();
  return kept || null;
}

/* ---------------------------------------------------------------- labs */

const LAB_NAMES = {
  alibaba: "Alibaba",
  amazon: "Amazon",
  anthropic: "Anthropic",
  "aion-labs": "Aion Labs",
  "aleph-alpha": "Aleph Alpha",
  "arcee-ai": "Arcee AI",
  baai: "BAAI",
  baidu: "Baidu",
  "black-forest-labs": "Black Forest Labs",
  "bytedance-seed": "ByteDance Seed",
  cohere: "Cohere",
  deepseek: "DeepSeek",
  elevenlabs: "ElevenLabs",
  google: "Google",
  ibm: "IBM",
  inclusionai: "inclusionAI",
  meituan: "Meituan",
  meta: "Meta",
  microsoft: "Microsoft",
  minimax: "MiniMax",
  mistral: "Mistral",
  moonshotai: "Moonshot AI",
  nousresearch: "Nous Research",
  nvidia: "NVIDIA",
  openai: "OpenAI",
  openbmb: "OpenBMB",
  perplexity: "Perplexity",
  "sentence-transformers": "Sentence Transformers",
  sao10k: "Sao10K",
  tencent: "Tencent",
  thedrummer: "TheDrummer",
  voyageai: "Voyage AI",
  xai: "xAI",
  xiaomi: "Xiaomi",
  zhipuai: "Zhipu AI",
};

const NAME_RULES = [
  [/^claude/i, "anthropic"],
  [/^(gpt|o\d|chatgpt|dall-?e|whisper|tts-|text-embedding|codex|sora|omni-moderation)/i, "openai"],
  [/^(gemini|gemma|imagen|veo|palm|learnlm|nano banana|lyria)/i, "google"],
  [/^(llama|muse)/i, "meta"],
  [/^(mistral|mixtral|codestral|devstral|magistral|pixtral|ministral|voxtral)/i, "mistral"],
  [/^grok/i, "xai"],
  [/^deepseek/i, "deepseek"],
  [/^(qwen|qwq|qvq|wan\d)/i, "alibaba"],
  [/^glm/i, "zhipuai"],
  [/^kimi/i, "moonshotai"],
  [/^(command|aya|embed-|rerank)/i, "cohere"],
  [/^(nova|titan)/i, "amazon"],
  [/^phi-?\d/i, "microsoft"],
  [/^nemotron/i, "nvidia"],
  [/^jamba/i, "ai21"],
  [/^minimax/i, "minimax"],
  [/^(seed|doubao|seedance|seedream)/i, "bytedance-seed"],
  [/^ernie/i, "baidu"],
  [/^hunyuan/i, "tencent"],
  [/^mimo/i, "xiaomi"],
  [/^flux/i, "black-forest-labs"],
  [/^sonar/i, "perplexity"],
  [/^granite/i, "ibm"],
  [/^hermes/i, "nousresearch"],
  [/^voyage/i, "voyageai"],
  [/^step-?\d/i, "stepfun"],
  [/^(ling|ring)-/i, "inclusionai"],
  [/^longcat/i, "meituan"],
  [/^solar/i, "upstage"],
  [/^mercury/i, "inception"],
];

const ID_ALIASES = {
  "meta-llama": "meta",
  mistralai: "mistral",
  "x-ai": "xai",
  qwen: "alibaba",
  "z-ai": "zhipuai",
  moonshot: "moonshotai",
  "deepseek-ai": "deepseek",
  "ibm-granite": "ibm",
  bytedance: "bytedance-seed",
  minimaxai: "minimax",
};

const providers = Object.values(modelsDev);
const providerById = new Map(providers.map((p) => [p.id, p]));

const canonicalLabs = new Set();
for (const p of providers) {
  for (const m of Object.values(p.models ?? {})) {
    if (m.canonical_model_id) canonicalLabs.add(m.canonical_model_id.split("/")[0]);
  }
}

function titleCase(id) {
  return id
    .split(/[-_.]/)
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(" ");
}

function labName(id) {
  return LAB_NAMES[id] ?? providerById.get(id)?.name ?? titleCase(id);
}

const LAB_HINTS = new Map();
for (const [id, name] of Object.entries(LAB_NAMES)) {
  LAB_HINTS.set(normName(name), id);
  LAB_HINTS.set(normName(id), id);
}
for (const [alias, id] of Object.entries(ID_ALIASES)) LAB_HINTS.set(normName(alias), id);
LAB_HINTS.set("zai", "zhipuai");
LAB_HINTS.set("mistralai", "mistral");
LAB_HINTS.set("moonshot", "moonshotai");

const providerNames = new Set(
  providers.flatMap((provider) => [normName(provider.id), normName(provider.name ?? "")]),
);

/** "OpenAI: GPT-6 Luna (DeepInfra)" → { name: "GPT-6 Luna", hint: "openai" } */
function cleanName(raw) {
  let name = raw.trim();
  let hint = null;
  const prefix = name.match(/^([^:]{2,40}):\s+(.+)$/);
  if (prefix) {
    hint = LAB_HINTS.get(normName(prefix[1])) ?? null;
    name = prefix[2];
  }
  const suffix = name.match(/^(.+?)\s*\(([^)]+)\)$/);
  if (suffix && providerNames.has(normName(suffix[2]))) name = suffix[1];
  return { name, hint };
}

function inferLab(model, providerId) {
  const bare = model.id.includes("/") ? model.id.split("/").pop() : model.id;
  const { name, hint } = cleanName(model.name);
  if (hint && canonicalLabs.has(hint)) return hint;
  for (const [rule, lab] of NAME_RULES) {
    if (rule.test(name) || rule.test(bare)) return lab;
  }
  if (model.id.includes("/")) {
    const prefix = model.id.split("/")[0].toLowerCase();
    const lab = ID_ALIASES[prefix] ?? prefix;
    if (canonicalLabs.has(lab)) return lab;
  }
  if (canonicalLabs.has(providerId)) return providerId;
  return providerId;
}

function slug(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normName(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

/* ------------------------------------------------------------ offerings */

const num = (value) => (typeof value === "number" && Number.isFinite(value) ? value : null);
const bool = (value) => (typeof value === "boolean" ? value : null);

function reasoningOptions(options) {
  if (!Array.isArray(options)) return [];
  return options
    .map((option) => {
      if (option.type === "effort" && Array.isArray(option.values)) {
        return `Effort: ${option.values.join(", ")}`;
      }
      if (option.type === "budget_tokens") {
        const bounds = [
          option.min ? `≥ ${option.min.toLocaleString("en-US")}` : null,
          option.max ? `≤ ${option.max.toLocaleString("en-US")}` : null,
        ].filter(Boolean);
        return `Budget tokens${bounds.length ? ` ${bounds.join(", ")}` : ""}`;
      }
      if (option.type === "toggle") return "On / off";
      return option.type ? titleCase(String(option.type)) : null;
    })
    .filter(Boolean);
}

function costOf(cost = {}) {
  return {
    input: num(cost.input),
    output: num(cost.output),
    reasoning: num(cost.reasoning),
    cacheRead: num(cost.cache_read),
    cacheWrite: num(cost.cache_write),
    inputAudio: num(cost.input_audio),
    outputAudio: num(cost.output_audio),
  };
}

function offeringOf(provider, model) {
  const cost = model.cost ?? {};
  const over = cost.context_over_200k;
  return {
    providerId: provider.id,
    modelId: model.id,
    name: cleanName(model.name).name,
    family: model.family ?? null,
    description: scrubText(model.description),
    type: model.type ?? "text",
    status: model.status ?? null,
    attachment: bool(model.attachment),
    reasoning: bool(model.reasoning),
    reasoningOptions: reasoningOptions(model.reasoning_options),
    toolCall: bool(model.tool_call),
    structuredOutput: bool(model.structured_output),
    temperature: bool(model.temperature),
    interleaved: model.interleaved ? (model.interleaved.field ?? true) : null,
    openWeights: bool(model.open_weights),
    input: model.modalities?.input ?? [],
    output: model.modalities?.output ?? [],
    context: num(model.limit?.context),
    inputLimit: num(model.limit?.input),
    outputLimit: num(model.limit?.output),
    cost: costOf(cost),
    over200k: over ? costOf(over) : null,
    tiers: Array.isArray(cost.tiers)
      ? cost.tiers.map((tier) => ({
          size: num(tier.tier?.size),
          input: num(tier.input),
          output: num(tier.output),
        }))
      : [],
    modes: Object.entries(model.experimental?.modes ?? {}).map(([name, mode]) => ({
      name,
      input: num(mode.cost?.input),
      output: num(mode.cost?.output),
    })),
    knowledge: model.knowledge ?? null,
    releaseDate: model.release_date ?? null,
    lastUpdated: model.last_updated ?? null,
  };
}

/* --------------------------------------------------------------- groups */

const groups = new Map();
const byLabName = new Map();
const pending = [];

for (const provider of providers) {
  for (const model of Object.values(provider.models ?? {})) {
    if (!model.canonical_model_id) {
      pending.push([provider, model]);
      continue;
    }
    const id = model.canonical_model_id;
    const lab = id.split("/")[0];
    const group = groups.get(id) ?? { id, lab, rows: [] };
    group.rows.push(offeringOf(provider, model));
    groups.set(id, group);
    byLabName.set(`${lab}|${normName(cleanName(model.name).name)}`, id);
  }
}

for (const [provider, model] of pending) {
  const lab = inferLab(model, provider.id);
  if (!canonicalLabs.has(lab)) continue;
  const name = cleanName(model.name).name;
  const known = byLabName.get(`${lab}|${normName(name)}`);
  const id = known ?? `${lab}/${slug(name)}`;
  const group = groups.get(id) ?? { id, lab, rows: [] };
  group.rows.push(offeringOf(provider, model));
  groups.set(id, group);
  if (!known) byLabName.set(`${lab}|${normName(name)}`, id);
}

/** Sources used for joining data, not shown as providers. */
const HIDDEN_PROVIDERS = new Set(["openrouter"]);
for (const [id, group] of groups) {
  group.rows = group.rows.filter((row) => !HIDDEN_PROVIDERS.has(row.providerId));
  if (group.rows.length === 0) groups.delete(id);
}

function pickPrimary(group) {
  const rows = group.rows;
  const score = (row) =>
    (row.providerId === group.lab ? 100 : 0) +
    (row.cost.input !== null ? 10 : 0) +
    (row.status === "deprecated" ? -30 : 0) +
    (row.knowledge ? 2 : 0) +
    (row.structuredOutput !== null ? 1 : 0);
  return [...rows].sort((a, b) => score(b) - score(a))[0];
}

function firstValue(rows, pick) {
  for (const row of rows) {
    const value = pick(row);
    if (value !== null && value !== undefined && !(Array.isArray(value) && value.length === 0)) {
      return value;
    }
  }
  return null;
}

/* ----------------------------------------------------------- openrouter */

const orToGroup = new Map();
for (const model of Object.values(modelsDev.openrouter?.models ?? {})) {
  if (model.canonical_model_id) orToGroup.set(model.id, model.canonical_model_id);
}

const perMillion = (value) => {
  const n = Number(value);
  return Number.isFinite(n) && value !== undefined && value !== null ? Number((n * 1e6).toFixed(6)) : null;
};

const orByGroup = new Map();
for (const model of openRouter) {
  const bare = model.id.replace(/:.*$/, "");
  const candidates = [orToGroup.get(model.id), orToGroup.get(bare), bare, model.canonical_slug];
  const groupId = candidates.find((id) => id && groups.has(id));
  if (!groupId) continue;
  const existing = orByGroup.get(groupId);
  if (existing && model.id.includes(":")) continue;

  const aa = model.benchmarks?.artificial_analysis ?? null;
  const arena = (model.benchmarks?.design_arena ?? []).map((entry) => ({
    category: entry.category,
    elo: num(entry.elo),
    winRate: num(entry.win_rate),
    rank: num(entry.rank),
  }));

  orByGroup.set(groupId, {
    id: model.id,
    name: model.name,
    description: scrubText(model.description),
    created: model.created ? new Date(model.created * 1000).toISOString().slice(0, 10) : null,
    tokenizer: model.architecture?.tokenizer ?? null,
    instructType: model.architecture?.instruct_type ?? null,
    modality: model.architecture?.modality ?? null,
    supportedParameters: model.supported_parameters ?? [],
    moderated: bool(model.top_provider?.is_moderated),
    maxCompletion: num(model.top_provider?.max_completion_tokens),
    contextLength: num(model.context_length),
    huggingFace: model.hugging_face_id || null,
    expiration: model.expiration_date ?? null,
    pricing: {
      prompt: perMillion(model.pricing?.prompt),
      completion: perMillion(model.pricing?.completion),
      cacheRead: perMillion(model.pricing?.input_cache_read),
      cacheWrite: perMillion(model.pricing?.input_cache_write),
      reasoning: perMillion(model.pricing?.internal_reasoning),
      image: perMillion(model.pricing?.image),
      audio: perMillion(model.pricing?.audio),
      webSearch: model.pricing?.web_search ? Number(model.pricing.web_search) : null,
    },
    aa: aa
      ? {
          intelligence: num(aa.intelligence_index),
          coding: num(aa.coding_index),
          agentic: num(aa.agentic_index),
        }
      : null,
    arena,
  });
}

/* ---------------------------------------------------------------- build */

const models = [];
const offerings = {};

for (const group of groups.values()) {
  const primary = pickPrimary(group);
  const rows = [primary, ...group.rows.filter((row) => row !== primary)];
  const or = orByGroup.get(group.id) ?? null;
  const providerIds = [...new Set(group.rows.map((row) => row.providerId))].sort((a, b) =>
    (providerById.get(a)?.name ?? a).localeCompare(providerById.get(b)?.name ?? b),
  );
  const inputs = group.rows.map((row) => row.cost.input).filter((value) => value !== null);
  const arenaElos = (or?.arena ?? []).map((entry) => entry.elo).filter((value) => value !== null);

  const nameVotes = new Map();
  for (const row of group.rows) nameVotes.set(row.name, (nameVotes.get(row.name) ?? 0) + 1);
  const name = [...nameVotes.entries()].sort(
    (a, b) => b[1] - a[1] || (a[0] === primary.name ? -1 : b[0] === primary.name ? 1 : a[0].length - b[0].length),
  )[0][0];

  models.push({
    id: group.id,
    name,
    lab: group.lab,
    family: firstValue(rows, (row) => row.family),
    description: firstValue(rows, (row) => row.description) ?? or?.description ?? null,
    type: primary.type,
    status: primary.status,
    attachment: firstValue(rows, (row) => row.attachment),
    reasoning: primary.reasoning,
    reasoningOptions: firstValue(rows, (row) => row.reasoningOptions) ?? [],
    toolCall: primary.toolCall,
    structuredOutput: firstValue(rows, (row) => row.structuredOutput),
    temperature: firstValue(rows, (row) => row.temperature),
    interleaved: firstValue(rows, (row) => row.interleaved),
    openWeights: primary.openWeights,
    input: primary.input,
    output: primary.output,
    context: primary.context,
    inputLimit: firstValue(rows, (row) => row.inputLimit),
    outputLimit: primary.outputLimit,
    cost: primary.cost,
    over200k: firstValue(rows, (row) => row.over200k),
    tiers: firstValue(rows, (row) => row.tiers) ?? [],
    modes: firstValue(rows, (row) => row.modes) ?? [],
    knowledge: firstValue(rows, (row) => row.knowledge),
    releaseDate: firstValue(rows, (row) => row.releaseDate),
    lastUpdated: firstValue(rows, (row) => row.lastUpdated),
    primaryProvider: primary.providerId,
    providers: providerIds,
    offeringCount: group.rows.length,
    lowestInput: inputs.length ? Math.min(...inputs) : null,
    intelligence: or?.aa?.intelligence ?? null,
    coding: or?.aa?.coding ?? null,
    agentic: or?.aa?.agentic ?? null,
    arenaElo: arenaElos.length
      ? Math.round(arenaElos.reduce((sum, value) => sum + value, 0) / arenaElos.length)
      : null,
    openrouter: or,
  });

  offerings[group.id] = group.rows
    .map((row) => {
      const copy = { ...row };
      delete copy.description;
      delete copy.name;
      return copy;
    })
    .sort((a, b) =>
      (providerById.get(a.providerId)?.name ?? a.providerId).localeCompare(
        providerById.get(b.providerId)?.name ?? b.providerId,
      ),
    );
}

models.sort(
  (a, b) =>
    (b.lastUpdated ?? "").localeCompare(a.lastUpdated ?? "") || a.name.localeCompare(b.name),
);

/* ---------------------------------------------------------------- logos */

const FALLBACK = "f14bc05bbdcf56f04949d1df83e67300";
const LOBE = {
  amazon: "aws",
  microsoft: "microsoft",
  "bytedance-seed": "bytedance",
  ibm: "ibm",
  tencent: "tencent",
  baidu: "baidu",
  "black-forest-labs": "bfl",
  elevenlabs: "elevenlabs",
  voyageai: "voyage",
  nousresearch: "nousresearch",
  upstage: "upstage",
  sakana: "sakana",
  meituan: "longcat",
  inclusionai: "ling",
  rekaai: "reka",
  "arcee-ai": "arcee",
  baai: "baai",
  "aleph-alpha": "alephalpha",
  fireworks: "fireworks",
  chutes: "chutes",
  perceptron: "perceptron",
  essentialai: "essentialai",
  baichuan: "baichuan",
  cognitivecomputations: "dolphin",
  gmicloud: "gmicloud",
  morph: "morph",
  relace: "relace",
  "aion-labs": "aionlabs",
};

const labIds = [...new Set(models.map((model) => model.lab))];
const logoIds = [...new Set([...labIds, ...providers.map((p) => p.id)])];
const logos = new Set();

async function fetchSvg(url) {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const text = await res.text();
    return text.includes("<svg") ? text : null;
  } catch {
    return null;
  }
}

function cleanSvg(svg) {
  return svg
    .replace(/<title>[^<]*<\/title>/g, "")
    .replace(/<svg\b[^>]*>/, (tag) => tag.replace(/\s(width|height|style)="[^"]*"/g, ""));
}

if (!skipLogos) {
  await mkdir(LOGOS, { recursive: true });
  const queue = [...logoIds];
  await Promise.all(
    Array.from({ length: 12 }, async () => {
      while (queue.length) {
        const id = queue.shift();
        let svg = await fetchSvg(`https://models.dev/logos/${id}.svg`);
        if (svg && createHash("md5").update(svg).digest("hex") === FALLBACK) svg = null;
        if (!svg && LOBE[id]) {
          svg = await fetchSvg(`https://unpkg.com/@lobehub/icons-static-svg@latest/icons/${LOBE[id]}.svg`);
        }
        if (!svg) continue;
        await writeFile(path.join(LOGOS, `${id}.svg`), cleanSvg(svg));
        logos.add(id);
      }
    }),
  );
} else {
  const { readdir } = await import("node:fs/promises");
  for (const file of await readdir(LOGOS).catch(() => [])) {
    if (file.endsWith(".svg")) logos.add(file.slice(0, -4));
  }
}

/* --------------------------------------------------------------- output */

const offeredBy = new Map();
const labsBy = new Map();
for (const model of models) {
  for (const row of offerings[model.id]) {
    offeredBy.set(row.providerId, (offeredBy.get(row.providerId) ?? 0) + 1);
    const set = labsBy.get(row.providerId) ?? new Set();
    set.add(model.lab);
    labsBy.set(row.providerId, set);
  }
}

const providerList = providers
  .map((provider) => ({
    id: provider.id,
    name: provider.name,
    doc: provider.doc ?? null,
    npm: provider.npm ?? null,
    env: provider.env ?? [],
    api: provider.api ?? null,
    logo: logos.has(provider.id),
    modelCount: offeredBy.get(provider.id) ?? 0,
    labCount: labsBy.get(provider.id)?.size ?? 0,
  }))
  .filter((provider) => provider.modelCount > 0)
  .sort((a, b) => b.modelCount - a.modelCount || a.name.localeCompare(b.name));

const labList = labIds
  .map((id) => {
    const own = models.filter((model) => model.lab === id);
    return {
      id,
      name: labName(id),
      logo: logos.has(id),
      modelCount: own.length,
      openCount: own.filter((model) => model.openWeights).length,
      providerCount: new Set(own.flatMap((model) => model.providers)).size,
      latest: own[0]?.id ?? null,
    };
  })
  .sort((a, b) => b.modelCount - a.modelCount || a.name.localeCompare(b.name));

const catalog = {
  generatedAt: new Date().toISOString(),
  sources: {
    modelsDev: "https://models.dev",
    openRouter: "https://openrouter.ai/models",
  },
  labs: labList,
  providers: providerList,
  models,
};

await mkdir(DATA, { recursive: true });
await writeFile(path.join(DATA, "catalog.json"), JSON.stringify(catalog));
await writeFile(path.join(DATA, "offerings.json"), JSON.stringify(offerings));

console.log(
  `models ${models.length} · labs ${labList.length} · providers ${providerList.length} · ` +
    `offerings ${Object.values(offerings).reduce((sum, rows) => sum + rows.length, 0)} · ` +
    `openrouter ${orByGroup.size} · logos ${logos.size}`,
);
