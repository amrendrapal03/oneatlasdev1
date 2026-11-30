import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { listLabs, listModels, listProviders } from "@/lib/data";

export const dynamic = "force-static";

export async function GET() {
  const sql = getDb();

  if (sql) {
    try {
      const modelStats = await sql`
        SELECT
          COUNT(*)::int as total_models,
          COUNT(DISTINCT lab)::int as total_labs,
          COUNT(DISTINCT primary_provider)::int as total_providers,
          AVG(arena_elo)::numeric(10,2) as avg_arena_elo,
          MAX(arena_elo)::numeric(10,2) as max_arena_elo,
          COUNT(CASE WHEN reasoning = true THEN 1 END)::int as reasoning_models,
          COUNT(CASE WHEN open_weights = true THEN 1 END)::int as open_weights_models
        FROM oneatlas.models;
      `;

      if (modelStats.length > 0) {
        return NextResponse.json({
          source: "neon_database",
          stats: modelStats[0],
        });
      }
    } catch (err) {
      console.warn("DB stats fallback:", err);
    }
  }

  // Fallback to local data
  const models = listModels();
  const labs = listLabs();
  const providers = listProviders();

  return NextResponse.json({
    source: "local_cache",
    stats: {
      total_models: models.length,
      total_labs: labs.length,
      total_providers: providers.length,
      reasoning_models: models.filter((m) => m.reasoning).length,
      open_weights_models: models.filter((m) => m.openWeights).length,
    },
  });
}

