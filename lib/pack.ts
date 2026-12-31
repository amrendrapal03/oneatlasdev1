/*
 * Sends lists of similar objects to the browser in a fraction of the space. Instead of repeating
 * every field name on every row, each field travels once as a column, and repeated values are
 * written once and pointed to.
 */

type Column =
  | { o: Record<string, Column>; m?: number[]; z?: number[] }
  | { d: unknown[]; i: number[] }
  | { a: string[]; l: number[][] }
  | { v: unknown[]; m?: number[] };

const plain = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const words = (value: unknown): value is string[] => Array.isArray(value) && value.every((item) => typeof item === "string");
const places = (values: readonly unknown[], want: unknown) => values.flatMap((value, index) => (value === want ? [index] : []));

function pack(values: readonly unknown[]): Column {
  const known = values.filter((value) => value !== null && value !== undefined);
  if (known.length && known.every(plain)) {
    const o: Record<string, Column> = {};
    const rows = values.map((value) => (plain(value) ? value : {}));
    for (const key of new Set(rows.flatMap((row) => Object.keys(row)))) o[key] = pack(rows.map((row) => row[key]));
    const m = places(values, undefined);
    const z = places(values, null);
    return { o, ...(m.length ? { m } : {}), ...(z.length ? { z } : {}) };
  }
  if (known.length === values.length && known.length && known.every(words)) {
    const a = [...new Set((known as string[][]).flat())];
    const at = new Map(a.map((word, index) => [word, index]));
    return { a, l: (values as string[][]).map((list) => list.map((word) => at.get(word) ?? 0)) };
  }
  const texts = values.map((value) => (value === undefined ? undefined : JSON.stringify(value)));
  const distinct = [...new Set(texts)].filter((text): text is string => text !== undefined);
  if (distinct.length < values.length * 0.5) {
    const at = new Map(distinct.map((text, index) => [text, index]));
    return { d: distinct.map((text) => JSON.parse(text) as unknown), i: texts.map((text) => (text === undefined ? -1 : (at.get(text) ?? -1))) };
  }
  const m = places(values, undefined);
  return { v: values.map((value) => value ?? null), ...(m.length ? { m } : {}) };
}

function unpack(column: Column, size: number): unknown[] {
  if ("o" in column) {
    const rows: (Record<string, unknown> | null | undefined)[] = Array.from({ length: size }, () => ({}));
    for (const key of Object.keys(column.o)) {
      const values = unpack(column.o[key], size);
      for (let at = 0; at < size; at++) if (values[at] !== undefined) (rows[at] as Record<string, unknown>)[key] = values[at];
    }
    for (const at of column.m ?? []) rows[at] = undefined;
    for (const at of column.z ?? []) rows[at] = null;
    return rows;
  }
  if ("d" in column) return column.i.map((at) => (at < 0 ? undefined : column.d[at]));
  if ("a" in column) return column.l.map((list) => list.map((at) => column.a[at]));
  if (!column.m) return column.v;
  const values = [...column.v];
  for (const at of column.m) values[at] = undefined;
  return values;
}

/** A packed list that remembers what it holds. */
export type Packed<T> = { n: number; c: Column } & { __of?: T };

export const packRows = <T extends object>(rows: readonly T[]): Packed<T> => ({ n: rows.length, c: pack(rows) });
export const unpackRows = <T extends object>(packed: Packed<T>): T[] => (packed.n ? (unpack(packed.c, packed.n) as T[]) : []);
