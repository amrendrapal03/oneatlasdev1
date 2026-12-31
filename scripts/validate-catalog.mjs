#!/usr/bin/env node
/**
 * Validates data/catalog.json, data/offerings.json, and public/logos/
 * for schema integrity, duplicate IDs, negative prices, and missing assets.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "catalog.json"), "utf8"));
const offerings = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "offerings.json"), "utf8"));
const logosDir = path.join(ROOT, "public", "logos");
const logoFiles = new Set(fs.readdirSync(logosDir));

const errors = [];
const seenIds = new Set();

if (!Array.isArray(catalog.models) || catalog.models.length === 0) {
  errors.push("catalog.models must be a non-empty array");
}

for (const m of catalog.models || []) {
  if (!m.id || typeof m.id !== "string") errors.push("Model missing string id");
  if (seenIds.has(m.id)) errors.push(`Duplicate model id: ${m.id}`);
  seenIds.add(m.id);

  if (!m.name) errors.push(`Model ${m.id} missing name`);
  if (!m.lab) errors.push(`Model ${m.id} missing lab`);

  // Check slash-prefix safety for static export
  if (m.id.split("/").length > 2) {
    errors.push(`Model ${m.id} has >1 slash (causes static export EISDIR collision)`);
  }

  for (const field of ["input", "output", "reasoning", "cacheRead", "cacheWrite", "inputAudio", "outputAudio"]) {
    const val = m.cost?.[field];
    if (val !== null && val !== undefined && (typeof val !== "number" || val < 0 || Number.isNaN(val))) {
      errors.push(`Model ${m.id} has invalid cost.${field}: ${val}`);
    }
  }

  if (m.context !== null && m.context !== undefined && (typeof m.context !== "number" || m.context <= 0)) {
    errors.push(`Model ${m.id} has invalid context: ${m.context}`);
  }

  if (!offerings[m.id] || !Array.isArray(offerings[m.id]) || offerings[m.id].length === 0) {
    errors.push(`Model ${m.id} missing offerings entry`);
  }

  if (!logoFiles.has(`${m.lab}.svg`)) {
    errors.push(`Missing lab SVG logo: public/logos/${m.lab}.svg`);
  }
}

for (const p of catalog.providers || []) {
  if (!p.id) errors.push("Provider missing id");
  if (!logoFiles.has(`${p.id}.svg`)) {
    errors.push(`Missing provider SVG logo: public/logos/${p.id}.svg`);
  }
}

if (errors.length > 0) {
  console.error(`Validation failed with ${errors.length} error(s):`);
  for (const err of errors.slice(0, 25)) console.error(`  - ${err}`);
  process.exit(1);
}

console.log(
  `Validated ${catalog.models.length} models, ${catalog.labs.length} labs, ${catalog.providers.length} providers — 0 errors.`
);
