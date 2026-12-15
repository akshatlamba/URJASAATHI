"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { EmptyState, ErrorState, TableSkeleton } from "./StateViews";

export interface DataTableColumn<T> {
  key: string;
  header: string;
  className?: string;
  render: (row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  columns: readonly DataTableColumn<T>[];
  rows: readonly T[];
  getRowKey: (row: T) => string;
  getRowClassName?: (row: T) => string;
  onRowClick?: (row: T) => void;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  maxHeightClass?: string;
  headerSlot?: React.ReactNode;
}

export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  getRowClassName,
  onRowClick,
  loading = false,
  error = null,
  onRetry,
  emptyTitle = "No complaints match your filter",
  emptyDescription = "Adjust your search or filter selections to inspect queued records.",
  emptyActionLabel,
  onEmptyAction,
  maxHeightClass = "max-h-[540px]",
  headerSlot,
}: DataTableProps<T>) {
  const rowRefs = useRef<Map<string, HTMLTableRowElement>>(new Map());
  const prevTops = useRef<Map<string, number>>(new Map());

  useLayoutEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const nextTops = new Map<string, number>();
    rows.forEach((row) => {
      const key = getRowKey(row);
      const el = rowRefs.current.get(key);
      if (!el) return;
      const rect = el.getBoundingClientRect();
      nextTops.set(key, rect.top);
      const prevTop = prevTops.current.get(key);
      if (prevTop !== undefined) {
        const delta = prevTop - rect.top;
        if (Math.abs(delta) > 2) {
          el.animate(
            [
              { transform: `translateY(${delta}px)` },
              { transform: "translateY(0)" },
            ],
            { duration: 240, easing: "cubic-bezier(0.2, 0, 0, 1)" }
          );
        }
      }
    });
    prevTops.current = nextTops;
  }, [rows, getRowKey]);

  useEffect(() => {
    if (loading) {
      prevTops.current.clear();
    }
  }, [loading]);

  if (loading) {
    return <TableSkeleton rows={6} />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={onRetry} />;
  }

  if (rows.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        actionLabel={emptyActionLabel}
        onAction={onEmptyAction}
      />
    );
  }

  return (
    <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded overflow-hidden">
      {headerSlot}
      <div className={`overflow-x-auto ${maxHeightClass}`}>
        <table className="w-full text-left border-collapse">
          <thead className="sticky top-0 z-10 bg-light-surface-container-lowest border-b border-light-outline-variant">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`px-gutter-md py-gutter-md ${col.className ?? ""}`}
                >
                  <span className="font-label text-label-sm uppercase text-light-on-surface-variant whitespace-nowrap">
                    {col.header}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant">
            {rows.map((row) => {
              const key = getRowKey(row);
              const extraClass = getRowClassName ? getRowClassName(row) : "";
              return (
                <tr
                  key={key}
                  ref={(el) => {
                    if (el) rowRefs.current.set(key, el);
                    else rowRefs.current.delete(key);
                  }}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  tabIndex={onRowClick ? 0 : undefined}
                  onKeyDown={
                    onRowClick
                      ? (e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            onRowClick(row);
                          }
                        }
                      : undefined
                  }
                  className={`transition-colors duration-state-change ${
                    onRowClick ? "cursor-pointer" : ""
                  } ${extraClass}`}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-gutter-md py-3.5 ${col.className ?? ""}`}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
