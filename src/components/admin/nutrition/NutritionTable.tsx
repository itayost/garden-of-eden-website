"use client";

import { useState } from "react";
import Link from "next/link";
import { parseAsString, parseAsStringLiteral, useQueryState } from "nuqs";
import { Check, ChevronLeft } from "lucide-react";
import { FilterBar } from "@/components/admin/lists/FilterBar";
import { FilterChips } from "@/components/admin/lists/FilterChips";
import {
  LIST_CARD_CLASS,
  LIST_EMPTY_CLASS,
  LIST_TABLE_CLASS,
  ROW_BUTTON_CLASS,
} from "@/components/admin/lists/list-styles";
import { SimpleTablePagination } from "@/components/admin/TablePagination";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  matchesGap,
  missingNutrition,
  narrowRows,
  NUTRITION_GAP_LABELS,
  NUTRITION_GAPS,
  type NutritionRow,
} from "@/features/nutrition/lib/nutrition-gaps";
import { POSITION_FILTER_ALL, positionFilterOptions } from "@/lib/admin/position-filter";
import { cn } from "@/lib/utils";
import { POSITION_LABELS_HE, type PlayerPosition } from "@/types/player-stats";

const PAGE_SIZE = 20;

/** Every trainee with the two menus and the recommendations, filtered by what is missing. */
export function NutritionTable({ rows }: { rows: NutritionRow[] }) {
  const [search, setSearch] = useQueryState("q", parseAsString.withDefault(""));
  const [position, setPosition] = useQueryState("position", parseAsString.withDefault(POSITION_FILTER_ALL));
  const [gap, setGap] = useQueryState("missing", parseAsStringLiteral(NUTRITION_GAPS).withDefault("all"));
  const [page, setPage] = useState(0);

  const narrowed = narrowRows(rows, search, position);
  const shown = narrowed.filter((row) => matchesGap(row, gap));
  const pageRows = shown.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  return (
    <div className="space-y-3 lg:space-y-4">
      <div className="flex flex-col-reverse gap-3 lg:flex-row lg:items-center lg:justify-between">
        <FilterChips
          label="מה חסר"
          chips={NUTRITION_GAPS.map((key) => ({
            key,
            label: NUTRITION_GAP_LABELS[key],
            count: narrowed.filter((row) => matchesGap(row, key)).length,
          }))}
          picked={gap}
          onPick={(key) => {
            void setGap(key === "all" ? null : key);
            setPage(0);
          }}
        />
        <FilterBar
          search={search}
          onSearchChange={(value) => {
            void setSearch(value || null);
            setPage(0);
          }}
          filters={[
            {
              kind: "select",
              key: "position",
              label: "עמדה",
              value: position,
              all: POSITION_FILTER_ALL,
              options: positionFilterOptions,
              onChange: (value) => {
                void setPosition(value === POSITION_FILTER_ALL ? null : value);
                setPage(0);
              },
            },
          ]}
          resultLabel={`${shown.length} שחקנים`}
        />
      </div>

      <div className={LIST_CARD_CLASS}>
        {pageRows.length === 0 ? (
          <p className={LIST_EMPTY_CLASS}>{rows.length === 0 ? "אין שחקנים רשומים" : "לא נמצאו שחקנים מתאימים"}</p>
        ) : (
          <>
            <Table className={cn("hidden lg:table", LIST_TABLE_CLASS)}>
              <TableHeader>
                <TableRow>
                  <TableHead>שחקן</TableHead>
                  <TableHead>עמדה</TableHead>
                  <TableHead>תפריט ליום אימון</TableHead>
                  <TableHead>תפריט ליום מנוחה</TableHead>
                  <TableHead>המלצות</TableHead>
                  <TableHead>
                    <span className="sr-only">פעולה</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageRows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-bold">{row.full_name || "ללא שם"}</TableCell>
                    <TableCell>{POSITION_LABELS_HE[row.position as PlayerPosition] ?? "-"}</TableCell>
                    <TableCell>
                      <Has it={row.workoutMenu} />
                    </TableCell>
                    <TableCell>
                      <Has it={row.restMenu} />
                    </TableCell>
                    <TableCell>
                      <Has it={row.recommendations} />
                    </TableCell>
                    <TableCell className="text-end">
                      <Button asChild variant="outline" className={ROW_BUTTON_CLASS}>
                        <Link href={`/admin/nutrition/${row.id}`} aria-label={`פתיחה, ${row.full_name || "ללא שם"}`}>
                          פתיחה
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <ul className="divide-y divide-forest/10 lg:hidden">
              {pageRows.map((row) => (
                <li key={row.id}>
                  <Link href={`/admin/nutrition/${row.id}`} className="flex min-h-16 items-center gap-3 px-3.5 py-2.5">
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-bold">{row.full_name || "ללא שם"}</span>
                      <span className="block text-[13.5px] text-muted-foreground">{missingNutrition(row)}</span>
                    </span>
                    <ChevronLeft className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>

            <div className="border-t border-forest/10 px-2 empty:hidden">
              <SimpleTablePagination
                totalItems={shown.length}
                pageSize={PAGE_SIZE}
                currentPage={page}
                onPageChange={setPage}
                itemLabel="שחקנים"
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Has({ it }: { it: boolean }) {
  return it ? (
    <span className="inline-flex items-center gap-1.5">
      <Check className="size-4 text-done-ink" aria-hidden="true" />
      יש
    </span>
  ) : (
    <span className="text-muted-foreground">אין</span>
  );
}
