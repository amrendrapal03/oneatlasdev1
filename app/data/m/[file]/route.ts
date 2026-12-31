import { readFileSync } from "node:fs";
import path from "node:path";
import { compareFacts } from "@/lib/compare-facts";
import { getProvider, labBrand, listModels, offeringsFor } from "@/lib/data";
import { pack } from "@/lib/listings";
import type { RecordFile } from "@/lib/record";
import { SHARDS, shardOf } from "@/lib/shard";
import type { ApiRecord, Model } from "@/lib/types";

export const dynamic = "force-static";
export const dynamicParams = false;

type Params = { file: string };

export function generateStaticParams(): Params[] {
  return Array.from({ length: SHARDS }, (_, index) => ({ file: `${index.toString(16).padStart(2, "0")}.json` }));
}

let api: Map<string, ApiRecord> | null = null;
let shards: Map<string, Model[]> | null = null;

export async function GET(_request: Request, { params }: { params: Promise<Params> }) {
  const { file } = await params;
  // The public API is written before the site is built, so both always say the same thing.
  api ??= new Map((JSON.parse(readFileSync(path.join(process.cwd(), "public", "v1", "models.json"), "utf8")) as { data: ApiRecord[] }).data.map((model) => [model.id, model]));
  shards ??= Map.groupBy(listModels(), (model) => shardOf(model.id));
  const out: RecordFile = {};
  for (const model of shards.get(file.slice(0, 2)) ?? []) {
    const record = api.get(model.id);
    if (!record) continue;
    const listings = offeringsFor(model.id).map(pack);
    const { name, logo } = labBrand(model.lab);
    const providers = Object.fromEntries([...new Set([...record.providers, ...listings.map(([id]) => id)])].flatMap((id) => (getProvider(id) ? [[id, getProvider(id)?.name ?? id]] : [])));
    out[model.id] = { model: record, facts: compareFacts(model), listings, lab: { name, logo }, providers };
  }
  return Response.json(out);
}
