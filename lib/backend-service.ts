import { getDb } from "./db";
import { getModel, listLabs as getLocalLabs, listModels as getLocalModels, listProviders as getLocalProviders, offeringsFor as getLocalOfferings } from "./data";
import type { Lab, Model, Provider, Offering } from "./types";

export type ModelQueryParams = {
  q?: string;
  lab?: string;
  provider?: string;
  type?: string;
  sort?: "name" | "arena_elo" | "intelligence" | "coding" | "agentic" | "release_date";
  order?: "asc" | "desc";
  page?: number;
  limit?: number;
};

export type PaginatedResult<T> = {
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};

/**
 * Maps database model row to Model object.
 */
function mapModelRow(row: Record<string, unknown>): Model {
  return {
    id: String(row.id),
    name: String(row.name),
    lab: String(row.lab),
    family: row.family ? String(row.family) : null,
    description: row.description ? String(row.description) : null,
    type: String(row.type),
    status: row.status ? String(row.status) : null,
    attachment: row.attachment as boolean | null,
    reasoning: row.reasoning as boolean | null,
    reasoningOptions: Array.isArray(row.reasoning_options) ? (row.reasoning_options as string[]) : [],
    toolCall: row.tool_call as boolean | null,
    structuredOutput: row.structured_output as boolean | null,
    temperature: row.temperature as boolean | null,
    interleaved: row.interleaved as string | boolean | null,
    openWeights: row.open_weights as boolean | null,
    input: Array.isArray(row.input) ? (row.input as Model["input"]) : [],
    output: Array.isArray(row.output) ? (row.output as Model["output"]) : [],
    context: typeof row.context === "number" ? row.context : null,
    inputLimit: typeof row.input_limit === "number" ? row.input_limit : null,
    outputLimit: typeof row.output_limit === "number" ? row.output_limit : null,
    cost: (row.cost as Model["cost"]) || { input: null, output: null, reasoning: null, cacheRead: null, cacheWrite: null, inputAudio: null, outputAudio: null },
    over200k: (row.over200k as Model["over200k"]) || null,
    tiers: Array.isArray(row.tiers) ? (row.tiers as Model["tiers"]) : [],
    modes: Array.isArray(row.modes) ? (row.modes as Model["modes"]) : [],
    knowledge: row.knowledge ? String(row.knowledge) : null,
    releaseDate: row.release_date ? String(row.release_date) : null,
    lastUpdated: row.last_updated ? String(row.last_updated) : null,
    primaryProvider: String(row.primary_provider || "unknown"),
    providers: Array.isArray(row.providers) ? (row.providers as string[]) : [],
    offeringCount: Number(row.offering_count || 0),
    lowestInput: row.lowest_input != null ? Number(row.lowest_input) : null,
    intelligence: row.intelligence != null ? Number(row.intelligence) : null,
    coding: row.coding != null ? Number(row.coding) : null,
    agentic: row.agentic != null ? Number(row.agentic) : null,
    arenaElo: row.arena_elo != null ? Number(row.arena_elo) : null,
    metadata: (row.metadata as Model["metadata"]) || (row.openrouter as Model["metadata"]) || null,
  };
}

/**
 * High-performance querying of Models with server-side pagination, searching, and filtering.
 */
export async function getModels(params: ModelQueryParams = {}): Promise<PaginatedResult<Model>> {
  const sql = getDb();
  const page = Math.max(1, params.page || 1);
  const limit = Math.min(100, Math.max(1, params.limit || 50));
  const offset = (page - 1) * limit;

  // If Neon DB is available, query with optimized SQL
  if (sql) {
    try {
      const q = params.q ? `%${params.q.trim().toLowerCase()}%` : null;
      const lab = params.lab || null;
      const provider = params.provider || null;
      const type = params.type || null;

      // Safe parameter-driven query
      const rows = await sql`
        SELECT *
        FROM oneatlas.models
        WHERE (${q}::text IS NULL OR LOWER(name) LIKE ${q} OR LOWER(id) LIKE ${q} OR LOWER(lab) LIKE ${q})
          AND (${lab}::text IS NULL OR lab = ${lab})
          AND (${type}::text IS NULL OR type = ${type})
          AND (${provider}::text IS NULL OR ${provider} = ANY(providers))
        ORDER BY
          CASE WHEN ${params.sort === "arena_elo"} THEN arena_elo END DESC NULLS LAST,
          CASE WHEN ${params.sort === "intelligence"} THEN intelligence END DESC NULLS LAST,
          CASE WHEN ${params.sort === "coding"} THEN coding END DESC NULLS LAST,
          CASE WHEN ${params.sort === "release_date"} THEN release_date END DESC NULLS LAST,
          name ASC
        LIMIT ${limit} OFFSET ${offset};
      `;

      const countResult = await sql`
        SELECT COUNT(*)::int as total
        FROM oneatlas.models
        WHERE (${q}::text IS NULL OR LOWER(name) LIKE ${q} OR LOWER(id) LIKE ${q} OR LOWER(lab) LIKE ${q})
          AND (${lab}::text IS NULL OR lab = ${lab})
          AND (${type}::text IS NULL OR type = ${type})
          AND (${provider}::text IS NULL OR ${provider} = ANY(providers));
      `;

      const total = countResult[0]?.total || 0;
      return {
        data: rows.map(mapModelRow),
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (err) {
      console.warn("Neon DB query fallback to local cache:", err);
    }
  }

  // Graceful fallback to in-memory JSON
  let filtered = getLocalModels();
  if (params.q) {
    const qLower = params.q.toLowerCase();
    filtered = filtered.filter((m) => m.name.toLowerCase().includes(qLower) || m.id.toLowerCase().includes(qLower) || m.lab.toLowerCase().includes(qLower));
  }
  if (params.lab) {
    filtered = filtered.filter((m) => m.lab === params.lab);
  }
  if (params.provider) {
    filtered = filtered.filter((m) => m.providers.includes(params.provider!));
  }
  if (params.type) {
    filtered = filtered.filter((m) => m.type === params.type);
  }

  const total = filtered.length;
  const data = filtered.slice(offset, offset + limit);
  return {
    data,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}

/**
 * Get a single model by ID.
 */
export async function getModelById(id: string): Promise<{ model: Model | null; offerings: Offering[] }> {
  const sql = getDb();
  if (sql) {
    try {
      const rows = await sql`SELECT * FROM oneatlas.models WHERE id = ${id} LIMIT 1;`;
      if (rows.length > 0) {
        const model = mapModelRow(rows[0]);
        const offRows = await sql`SELECT raw FROM oneatlas.offerings WHERE model_id = ${id};`;
        const offerings = offRows.map((r) => r.raw as Offering);
        return { model, offerings: offerings.length > 0 ? offerings : getLocalOfferings(id) };
      }
    } catch (err) {
      console.warn("Neon DB model fetch fallback:", err);
    }
  }

  const model = getModel(id);
  return { model, offerings: model ? getLocalOfferings(id) : [] };
}

/**
 * List all labs.
 */
export async function getLabs(): Promise<Lab[]> {
  const sql = getDb();
  if (sql) {
    try {
      const rows = await sql`SELECT * FROM oneatlas.labs ORDER BY model_count DESC, name ASC;`;
      if (rows.length > 0) {
        return rows.map((r) => ({
          id: String(r.id),
          name: String(r.name),
          logo: Boolean(r.logo),
          modelCount: Number(r.model_count),
          openCount: Number(r.open_count),
          providerCount: Number(r.provider_count),
          latest: r.latest ? String(r.latest) : null,
        }));
      }
    } catch (err) {
      console.warn("Neon DB labs query fallback:", err);
    }
  }
  return getLocalLabs();
}

/**
 * List all providers.
 */
export async function getProviders(): Promise<Provider[]> {
  const sql = getDb();
  if (sql) {
    try {
      const rows = await sql`SELECT * FROM oneatlas.providers ORDER BY model_count DESC, name ASC;`;
      if (rows.length > 0) {
        return rows.map((r) => ({
          id: String(r.id),
          name: String(r.name),
          doc: r.doc ? String(r.doc) : null,
          npm: r.npm ? String(r.npm) : null,
          env: Array.isArray(r.env) ? (r.env as string[]) : [],
          api: r.api ? String(r.api) : null,
          logo: Boolean(r.logo),
          modelCount: Number(r.model_count),
          labCount: Number(r.lab_count),
        }));
      }
    } catch (err) {
      console.warn("Neon DB providers query fallback:", err);
    }
  }
  return getLocalProviders();
}

/**
 * Insert or update a model in Neon database.
 */
export async function upsertModel(model: Partial<Model> & { id: string; name: string; lab: string; type: string }): Promise<boolean> {
  const sql = getDb();
  if (!sql) return false;

  await sql`
    INSERT INTO oneatlas.models (
      id, name, lab, type, family, description, context, lowest_input, intelligence, arena_elo, primary_provider, updated_at
    ) VALUES (
      ${model.id}, ${model.name}, ${model.lab}, ${model.type}, ${model.family || null},
      ${model.description || null}, ${model.context || null}, ${model.lowestInput || null},
      ${model.intelligence || null}, ${model.arenaElo || null}, ${model.primaryProvider || model.lab}, now()
    )
    ON CONFLICT (id) DO UPDATE SET
      name = EXCLUDED.name,
      lab = EXCLUDED.lab,
      type = EXCLUDED.type,
      family = COALESCE(EXCLUDED.family, oneatlas.models.family),
      description = COALESCE(EXCLUDED.description, oneatlas.models.description),
      context = COALESCE(EXCLUDED.context, oneatlas.models.context),
      lowest_input = COALESCE(EXCLUDED.lowest_input, oneatlas.models.lowest_input),
      intelligence = COALESCE(EXCLUDED.intelligence, oneatlas.models.intelligence),
      arena_elo = COALESCE(EXCLUDED.arena_elo, oneatlas.models.arena_elo),
      updated_at = now();
  `;
  return true;
}

