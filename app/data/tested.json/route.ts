import { allRows, tableFile } from "@/lib/table-file";

export const dynamic = "force-static";

/** The models with a published score: what most people look at first. */
export function GET() {
  return Response.json(tableFile(allRows().filter((row) => row.tested)));
}
