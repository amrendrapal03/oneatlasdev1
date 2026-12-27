import { NextRequest, NextResponse } from "next/server";
import { getModelById } from "@/lib/backend-service";
import { listModels } from "@/lib/data";

export const dynamic = "force-static";

export function generateStaticParams() {
  return listModels().slice(0, 1500).map((m) => ({ id: m.id.split("/") }));
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string[] }> }
) {
  try {
    const resolvedParams = await params;
    const modelId = resolvedParams.id.map(decodeURIComponent).join("/");

    const { model, offerings } = await getModelById(modelId);

    if (!model) {
      return NextResponse.json(
        { error: "Model not found", id: modelId },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { model, offerings },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  } catch (error) {
    console.error("GET /api/models/[...id] error:", error);
    return NextResponse.json(
      { error: "Failed to retrieve model details" },
      { status: 500 }
    );
  }
}
