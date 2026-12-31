import { listModels, offeringsFor } from "@/lib/data";
import { pack, PREBUILT, type ListingFile } from "@/lib/listings";

export const dynamic = "force-static";

export function GET() {
  const file: ListingFile = {};
  for (const model of listModels().slice(PREBUILT)) file[model.id] = offeringsFor(model.id).map(pack);
  return Response.json(file);
}
