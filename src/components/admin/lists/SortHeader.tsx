"use client";

import type { Column } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { cn } from "@/lib/utils";

/** A table column's name as a button that sorts by it. */
export function SortHeader<T>({ column, children }: { column: Column<T>; children: React.ReactNode }) {
  const sorted = column.getIsSorted();
  const Icon = sorted === "asc" ? ArrowUp : sorted === "desc" ? ArrowDown : ArrowUpDown;
  return (
    <button
      type="button"
      onClick={() => column.toggleSorting(sorted === "asc")}
      className={cn(
        "-mx-2 inline-flex h-9 items-center gap-1.5 rounded-lg px-2 outline-none hover:bg-chip/60 focus-visible:ring-[3px] focus-visible:ring-ring",
        sorted && "font-bold text-foreground",
      )}
    >
      {children}
      <Icon className="size-3.5" aria-hidden="true" />
    </button>
  );
}

/** A sorted column's `aria-sort`. */
export const ariaSort = <T,>(column: Column<T>): "ascending" | "descending" | undefined => {
  const sorted = column.getIsSorted();
  if (!sorted) return undefined;
  return sorted === "asc" ? "ascending" : "descending";
};
