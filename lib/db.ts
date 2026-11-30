import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

const dbUrl = process.env.DATABASE_URL;
export const DB_SCHEMA = process.env.DB_SCHEMA || "oneatlas";

let sqlClient: NeonQueryFunction<false, false> | null = null;

/**
 * Returns a pooled, serverless Neon SQL query instance.
 * Re-uses instance across serverless function executions.
 */
export function getDb(): NeonQueryFunction<false, false> | null {
  if (!dbUrl) {
    return null;
  }
  if (!sqlClient) {
    sqlClient = neon(dbUrl);
  }
  return sqlClient;
}

/**
 * Check whether Neon DB is configured and reachable.
 */
export async function testDbConnection(): Promise<{ ok: boolean; latencyMs?: number; error?: string }> {
  const sql = getDb();
  if (!sql) {
    return { ok: false, error: "DATABASE_URL is not configured" };
  }

  const start = Date.now();
  try {
    const result = await sql`SELECT 1 as connected;`;
    const latencyMs = Date.now() - start;
    if (result && result.length > 0) {
      return { ok: true, latencyMs };
    }
    return { ok: false, error: "No response from database" };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, latencyMs: Date.now() - start, error: message };
  }
}

