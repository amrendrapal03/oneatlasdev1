import { listModels } from "@/lib/data";
import { compareFacts, type CompareFacts } from "@/lib/compare-facts";

export const dynamic = "force-static";

/** What Compare shows beyond the public models file, keyed by model. */
export function GET() {
  const file: Record<string, CompareFacts> = {};
  for (const model of listModels()) file[model.id] = compareFacts(model);
  return Response.json(file);
}
