import { allRows, tableFile } from "@/lib/table-file";

export const dynamic = "force-static";

export function GET() {
  return Response.json(tableFile(allRows()));
}
