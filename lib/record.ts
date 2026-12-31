import type { CompareFacts } from "@/lib/compare-facts";
import type { ListingFile } from "@/lib/listings";
import type { ApiRecord } from "@/lib/types";

/** Everything the browser may need about one model. */
export type ModelRecord = { model: ApiRecord; facts: CompareFacts; listings: ListingFile[string]; lab: { name: string; logo: boolean }; providers: Record<string, string> };
export type RecordFile = Record<string, ModelRecord>;
