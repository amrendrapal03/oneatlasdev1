import { NextResponse } from "next/server";
import { getProviders } from "@/lib/backend-service";

export const dynamic = "force-static";

export async function GET() {
  try {
    const providers = await getProviders();
    return NextResponse.json(
      { providers, total: providers.length },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      }
    );
  } catch (error) {
    console.error("GET /api/providers error:", error);
    return NextResponse.json(
      { error: "Failed to retrieve providers" },
      { status: 500 }
    );
  }
}

