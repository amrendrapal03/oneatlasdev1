import { getProvider, labBrand, listModels, providerBrand } from "@/lib/data";
import { packRows, type Packed } from "@/lib/pack";
import { toRow } from "@/lib/rows";
import type { Brand, ModelRow } from "@/lib/types";

export type TableFile = { rows: Packed<ModelRow>; labs: Packed<Brand>; providers: Packed<Brand> };

const unique = (ids: Iterable<string>) => [...new Set(ids)];

/** Rows for the models table, with only the names and logos those rows mention. */
export function tableFile(rows: ModelRow[]): TableFile {
  return {
    rows: packRows(rows),
    labs: packRows(unique(rows.map((row) => row.lab)).map(labBrand)),
    providers: packRows(unique(rows.flatMap((row) => [...row.providers, ...(row.facts.low ? [row.facts.low.provider] : [])])).filter((id) => getProvider(id)).map(providerBrand)),
  };
}

let all: ModelRow[] | null = null;
/** Every model as a table row, in catalog order. */
export function allRows() {
  return (all ??= listModels().map(toRow));
}

const HIDDEN = /(abliterated|uncensored|obliterat)/i;

/** The first page of the untouched table: tested models, best score first, most widely sold on a tie. */
export function firstPage(rows: ModelRow[], size = 50) {
  const tested = rows.filter((row) => row.tested);
  const shown = tested
    .filter((row) => !HIDDEN.test(`${row.name} ${row.id} ${row.lab}`))
    .sort((a, b) => (b.intelligence ?? -1) - (a.intelligence ?? -1) || b.providerCount - a.providerCount || a.name.localeCompare(b.name));
  return { page: shown.slice(0, size), start: shown.length, tested: tested.length };
}
