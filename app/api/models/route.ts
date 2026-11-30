import { NextRequest, NextResponse } from "next/server";
import { getModels, upsertModel } from "@/lib/backend-service";

export const dynamic = "force-static";

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const searchParams = url.searchParams;
    const q = searchParams.get("q") || undefined;
    const lab = searchParams.get("lab") || undefined;
    const provider = searchParams.get("provider") || undefined;
    const type = searchParams.get("type") || undefined;
    const sort = (searchParams.get("sort") as "name" | "arena_elo" | "intelligence" | "coding" | "agentic" | "release_date") || undefined;
    const order = (searchParams.get("order") as "asc" | "desc") || "desc";
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "50", 10);

    const result = await getModels({
      q,
      lab,
      provider,
      type,
      sort,
      order,
      page,
      limit,
    });

    return NextResponse.json(result, {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (error) {
    console.error("GET /api/models error:", error);
    return NextResponse.json(
      { error: "Failed to retrieve models" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (!body.id || !body.name || !body.lab || !body.type) {
      return NextResponse.json(
        { error: "Missing required fields: id, name, lab, type" },
        { status: 400 }
      );
    }

    const success = await upsertModel({
      id: body.id,
      name: body.name,
      lab: body.lab,
      type: body.type,
      family: body.family,
      description: body.description,
      context: body.context,
      lowestInput: body.lowestInput,
      intelligence: body.intelligence,
      arenaElo: body.arenaElo,
      primaryProvider: body.primaryProvider,
    });

    if (!success) {
      return NextResponse.json(
        { error: "Database not connected or unable to save model" },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { success: true, message: "Model upserted successfully", id: body.id },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/models error:", error);
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}
