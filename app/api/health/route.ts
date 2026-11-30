import { NextResponse } from "next/server";
import { testDbConnection } from "@/lib/db";

export const dynamic = "force-static";

export async function GET() {
  const dbStatus = await testDbConnection();

  return NextResponse.json({
    status: dbStatus.ok ? "healthy" : "degraded",
    database: {
      provider: "Neon PostgreSQL",
      connected: dbStatus.ok,
      latencyMs: dbStatus.latencyMs ?? null,
      error: dbStatus.error ?? null,
    },
    timestamp: new Date().toISOString(),
  }, {
    status: dbStatus.ok ? 200 : 503,
  });
}

