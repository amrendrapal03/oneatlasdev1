import { load } from "@/lib/remote";
import { PREBUILT } from "@/lib/listings";

/** Search index, in catalog order: [id, name, lab, providers, score] for every model. */
export type SearchIndex = {
  models: [id: string, name: string, lab: string, providers: number, score: number | null][];
  labs: [id: string, name: string, logo: boolean, count: number][];
  providers: [id: string, name: string, logo: boolean, count: number][];
};

let late: Set<string> | null = null;

export const loadSearch = () =>
  load<SearchIndex>("/search.json").then((index) => {
    // Pages are built ahead of time for the first models in the catalog.
    late ??= new Set(index.models.slice(PREBUILT).map(([id]) => id));
    return index;
  });

/** The model id when this address is drawn in the browser instead of being built ahead. */
export function lateModel(pathname: string) {
  if (!late || !pathname.startsWith("/models/")) return null;
  const id = decodeURIComponent(pathname.slice(8).replace(/\/+$/, ""));
  return late.has(id) ? id : null;
}
