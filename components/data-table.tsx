"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { useRouter } from "next/navigation";
import { Icon, SortIcon } from "@/components/icons";
import { useWide } from "@/components/use-wide";
import { cn } from "@/lib/cn";
import { lateModel } from "@/lib/unbuilt";

/*
 * One table for the whole product: sortable header that stays in view, pinned first column,
 * whole-row links, pages of 50, and a list layout on phones.
 */

export type SortDir = "asc" | "desc";
export type Sort = { key: string; dir: SortDir };
type SortValue = number | string | null;

export type Column<R> = {
  key: string;
  label: string;
  /** Shown on hover when the label needs explaining. */
  hint?: string;
  /** Minimum width in px; spare width is shared out in proportion. */
  width: number;
  align?: "left" | "right" | "center";
  /** Direction used the first time the column is sorted. */
  first?: SortDir;
  sort?: (row: R) => SortValue;
  cell: (row: R) => ReactNode;
};

export const PAGE_SIZE = 50;

export function nextSort<R>(current: Sort | null, column: Column<R>): Sort {
  if (current?.key === column.key) return { key: column.key, dir: current.dir === "asc" ? "desc" : "asc" };
  return { key: column.key, dir: column.first ?? "desc" };
}

/** Sorted copy. Unknown values always go last; `tie` settles equal ones. */
export function sortRows<R>(rows: readonly R[], columns: readonly Column<R>[], sort: Sort | null, tie: (a: R, b: R) => number): R[] {
  const pick = sort ? columns.find((column) => column.key === sort.key)?.sort : undefined;
  if (!sort || !pick) return [...rows];
  const factor = sort.dir === "asc" ? 1 : -1;
  return rows
    .map((row) => ({ row, value: pick(row) }))
    .sort((a, b) => {
      if (a.value === null && b.value === null) return tie(a.row, b.row);
      if (a.value === null) return 1;
      if (b.value === null) return -1;
      const diff = typeof a.value === "string" && typeof b.value === "string" ? a.value.localeCompare(b.value) : (a.value as number) - (b.value as number);
      return diff * factor || tie(a.row, b.row);
    })
    .map((item) => item.row);
}

/** Page state that returns to the first page whenever `resetKey` changes. `top` is scrolled to on page turns. */
export function usePager(total: number, resetKey: string, top: RefObject<HTMLElement | null>, size = PAGE_SIZE) {
  const [state, setState] = useState({ key: resetKey, page: 0 });
  const pages = Math.max(1, Math.ceil(total / size));
  const page = state.key === resetKey ? Math.min(state.page, pages - 1) : 0;

  function setPage(next: number) {
    setState({ key: resetKey, page: next });
    const anchor = top.current;
    if (anchor && anchor.getBoundingClientRect().top < 0) anchor.scrollIntoView();
  }

  return { page, pages, start: page * size, end: Math.min(total, (page + 1) * size), total, setPage };
}

export type PagerState = ReturnType<typeof usePager>;

export function Pager({ pager, noun }: { pager: PagerState; noun: string }) {
  const { page, pages, start, end, total, setPage } = pager;
  if (total === 0) return null;
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <p className="num text-[0.8125rem] text-muted" aria-live="polite">
        {pages > 1 ? `${(start + 1).toLocaleString("en-US")}–${end.toLocaleString("en-US")} of ` : ""}
        {total.toLocaleString("en-US")} {noun}
      </p>
      {pages > 1 ? (
        <div className="flex items-center gap-1">
          <button type="button" className="icon-btn" onClick={() => setPage(page - 1)} disabled={page === 0} aria-label="Previous page">
            <Icon name="left" />
          </button>
          <span className="num px-1 text-[0.8125rem] whitespace-nowrap text-ink-2">
            Page {page + 1} of {pages.toLocaleString("en-US")}
          </span>
          <button type="button" className="icon-btn" onClick={() => setPage(page + 1)} disabled={page >= pages - 1} aria-label="Next page">
            <Icon name="right" />
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function DataTable<R>({
  label,
  rows,
  total,
  offset = 0,
  columns,
  rowKey,
  rowHref,
  sort,
  onSort,
  mobile,
}: {
  label: string;
  /** The rows of the current page, already sorted. */
  rows: readonly R[];
  total: number;
  offset?: number;
  columns: readonly Column<R>[];
  rowKey: (row: R) => string;
  rowHref?: (row: R) => string;
  sort: Sort | null;
  onSort: (column: Column<R>) => void;
  /** Row layout for phones. Without it the table scrolls sideways there too. */
  mobile?: (row: R) => ReactNode;
}) {
  const router = useRouter();
  const wide = useWide();
  const head = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const template = columns.map((column) => `minmax(${column.width}px, ${column.width}fr)`).join(" ");
  const minWidth = columns.reduce((sum, column) => sum + column.width, 0);

  useScrollSync(head, body, wide);

  return (
    <>
      {mobile && wide === false ? null : (
      <div role="table" aria-label={label} aria-rowcount={total + 1} className={cn(mobile && "max-md:hidden")}>
        <div ref={head} role="rowgroup" className="dt-head">
          <div role="row" className="dt-row" style={{ gridTemplateColumns: template, minWidth }}>
            {columns.map((column, index) => {
              const on = sort?.key === column.key;
              return (
                <div
                  key={column.key}
                  role="columnheader"
                  aria-sort={on ? (sort.dir === "asc" ? "ascending" : "descending") : undefined}
                  title={column.hint}
                  data-align={column.align}
                  className={cn("dt-cell", index === 0 && "dt-pin")}
                >
                  {column.sort ? (
                    <button type="button" data-on={on} className={cn("dt-th", column.align === "right" && "flex-row-reverse")} onClick={() => onSort(column)}>
                      {column.label}
                      {on ? <SortIcon dir={sort.dir} /> : null}
                    </button>
                  ) : (
                    <span className="dt-th">{column.label}</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        <div ref={body} role="rowgroup" className="dt-body">
          {rows.map((row, position) => {
            const href = rowHref?.(row);
            return (
              <div
                key={rowKey(row)}
                role="row"
                aria-rowindex={offset + position + 2}
                data-href={href}
                className="dt-row dt-tr"
                style={{ gridTemplateColumns: template, minWidth }}
                onClick={
                  href
                    ? (event) => {
                        if ((event.target as HTMLElement).closest("a, button") || window.getSelection()?.toString()) return;
                        if (event.metaKey || event.ctrlKey) window.open(href, "_blank");
                        else if (lateModel(new URL(href, window.location.origin).pathname)) window.location.assign(href);
                        else router.push(href);
                      }
                    : undefined
                }
              >
                {columns.map((column, index) => (
                  <div key={column.key} role={index === 0 ? "rowheader" : "cell"} data-align={column.align} className={cn("dt-cell", index === 0 && "dt-pin")}>
                    {column.cell(row)}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
      )}
      {mobile && wide !== true ? (
        <ul aria-label={label} className="divide-y divide-hairline bg-surface px-4 md:hidden">
          {rows.map((row) => (
            <li key={rowKey(row)}>{mobile(row)}</li>
          ))}
        </ul>
      ) : null}
    </>
  );
}

/** Keeps the sticky header and the body scrolled to the same place sideways. */
function useScrollSync(head: RefObject<HTMLDivElement | null>, body: RefObject<HTMLDivElement | null>, shown: boolean | null) {
  useEffect(() => {
    const a = head.current;
    const b = body.current;
    if (!a || !b) return;
    const follow = (from: HTMLDivElement, to: HTMLDivElement) => () => {
      if (Math.abs(to.scrollLeft - from.scrollLeft) > 1) to.scrollLeft = from.scrollLeft;
      const scrolled = String(from.scrollLeft > 2);
      a.dataset.scrolled = scrolled;
      b.dataset.scrolled = scrolled;
    };
    const fromHead = follow(a, b);
    const fromBody = follow(b, a);
    a.addEventListener("scroll", fromHead, { passive: true });
    b.addEventListener("scroll", fromBody, { passive: true });
    return () => {
      a.removeEventListener("scroll", fromHead);
      b.removeEventListener("scroll", fromBody);
    };
  }, [body, head, shown]);
}

/** Table with its own sorting and paging, for pages that need no shared state. */
export function SortedTable<R>({
  rows,
  columns,
  defaultSort = null,
  resetKey = "",
  noun,
  tie,
  empty,
  pageSize,
  ...table
}: {
  label: string;
  rows: readonly R[];
  columns: readonly Column<R>[];
  defaultSort?: Sort | null;
  resetKey?: string;
  noun: string;
  tie: (a: R, b: R) => number;
  empty?: ReactNode;
  pageSize?: number;
  rowKey: (row: R) => string;
  rowHref?: (row: R) => string;
  mobile?: (row: R) => ReactNode;
}) {
  const [sort, setSort] = useState<Sort | null>(defaultSort);
  const sorted = useMemo(() => sortRows(rows, columns, sort, tie), [columns, rows, sort, tie]);
  const top = useRef<HTMLDivElement>(null);
  const pager = usePager(sorted.length, `${resetKey}|${sort?.key}|${sort?.dir}`, top, pageSize);
  return (
    <div ref={top} className="scroll-mt-20">
      {sorted.length === 0 ? (
        <Empty>{empty ?? "Nothing matches."}</Empty>
      ) : (
        <>
          <DataTable {...table} rows={sorted.slice(pager.start, pager.end)} total={sorted.length} offset={pager.start} columns={columns} sort={sort} onSort={(column) => setSort((current) => nextSort(current, column))} />
          <Pager pager={pager} noun={noun} />
        </>
      )}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="flex flex-col items-start gap-3 border-t border-line py-10 text-[0.9375rem] text-ink-2">{children}</div>;
}
