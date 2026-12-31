import { listModels } from "@/lib/data";
import { toRow } from "@/lib/rows";

export const dynamic = "force-static";

export function GET() {
  return Response.json(listModels().map(toRow));
}
