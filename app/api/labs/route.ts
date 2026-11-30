import { NextResponse } from "next/server";
import { getLabs } from "@/lib/backend-service";

export const dynamic = "force-static";

export async function GET() {
  try {
    const labs = await getLabs();
    return NextResponse.json(
      { labs, total: labs.length },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      }
    );
  } catch (error) {
    console.error("GET /api/labs error:", error);
    return NextResponse.json(
      { error: "Failed to retrieve labs" },
      { status: 500 }
    );
  }
}

