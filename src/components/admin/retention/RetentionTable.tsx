"use client";

import { useMemo } from "react";
import { useQueryState, parseAsString } from "nuqs";
import { FilterBar } from "@/components/admin/lists/FilterBar";
import { LIST_CARD_CLASS, LIST_EMPTY_CLASS, LIST_TABLE_CLASS } from "@/components/admin/lists/list-styles";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { LastTrainedData } from "@/features/absence/components/LastTrainedCell";
import type { RetentionNote } from "@/lib/actions/admin-retention";
import type { TrainerOption } from "@/lib/actions/admin-trainers-list";
import { matchesPositionFilter, positionFilterOptions, POSITION_FILTER_ALL } from "@/lib/admin/position-filter";
import type { RetentionEntry } from "@/lib/arbox/retention";
import type { RetentionViewEntry } from "@/lib/arbox/retention-branches";
import { retentionNoteKey } from "@/lib/retention/note-key";
import { cn } from "@/lib/utils";
import type { NoteColor } from "@/lib/validations/churned-customers";
import { normalizePhoneIL } from "@/lib/validations/common";
import { RetentionCards } from "./RetentionCard";
import { BRANCH_COLUMNS, monthName, RetentionReportCard, RetentionReportRow } from "./RetentionReportRow";

interface RetentionTableProps {
  /** The report month shown, stored with each call documented from it. */
  reportMonth: string;
  entries: readonly RetentionViewEntry[];
  /** The report month first, then the months before it. */
  monthKeys: readonly string[];
  notes: ReadonlyMap<string, RetentionNote>;
  onSaveNote: (traineePhone: string, traineeName: string, note: string, noteColor: NoteColor) => Promise<void>;
  traineePositions: Readonly<Record<string, string | null>>;
  trainers: TrainerOption[];
  onAssignTrainer: (traineePhone: string, traineeName: string, trainerId: string | null) => Promise<void>;
  movedKeys: ReadonlySet<string>;
  onMoveToChurned: (
    entry: RetentionEntry,
    note: string,
    noteColor: NoteColor,
    assignedTrainerId: string | null,
  ) => Promise<void>;
  /** The "אימון אחרון" column; null hides it (the read failed). */
  lastTrained: LastTrainedData | null;
}

/** One kind of plan in one month's report: who ends, how much they trained, and what staff did about it. */
export function RetentionTable({ entries, notes, traineePositions, ...rowProps }: RetentionTableProps) {
  const { monthKeys, lastTrained } = rowProps;
  const [search, setSearch] = useQueryState("q", parseAsString.withDefault(""));
  const [position, setPosition] = useQueryState("position", parseAsString.withDefault(POSITION_FILTER_ALL));

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return entries.filter((entry) => {
      if (needle && !entry.name.toLowerCase().includes(needle)) return false;
      const phone = normalizePhoneIL(entry.phone);
      return matchesPositionFilter(phone ? (traineePositions[phone] ?? null) : null, position);
    });
  }, [entries, search, position, traineePositions]);

  const keyed = rows.map((entry, i) => ({
    key: `${entry.user_id ?? entry.name}-${i}`,
    entry,
    note: notes.get(retentionNoteKey(entry)) ?? null,
  }));

  return (
    <div className="space-y-4">
      <FilterBar
        search={search}
        onSearchChange={(value) => setSearch(value || null)}
        filters={[
          {
            kind: "select",
            key: "position",
            label: "עמדה",
            value: position || POSITION_FILTER_ALL,
            all: POSITION_FILTER_ALL,
            options: positionFilterOptions,
            onChange: (value) => setPosition(value === POSITION_FILTER_ALL ? null : value),
          },
        ]}
      />

      {rows.length === 0 ? (
        <p className={cn(LIST_CARD_CLASS, LIST_EMPTY_CLASS)}>
          {entries.length === 0 ? "אין נתונים לחודש זה" : "אין לקוחות שמתאימים לסינון"}
        </p>
      ) : (
        <>
          <div className={cn(LIST_CARD_CLASS, "hidden xl:block")}>
            <Table className={cn(LIST_TABLE_CLASS, "[&_td]:!px-2 [&_td]:py-2 [&_th]:!px-2")}>
              <TableHeader>
                <TableRow className="[&_th]:!h-auto [&_th]:pb-0 [&_th]:pt-2.5 !border-0">
                  <TableHead rowSpan={2}>לקוח</TableHead>
                  <TableHead rowSpan={2}>מסתיים</TableHead>
                  <TableHead rowSpan={2}>
                    <span className="sr-only">שיחה</span>
                  </TableHead>
                  {lastTrained && (
                    <TableHead rowSpan={2} title="ביומן או ב-Arbox, בלי ביטולים מאוחרים">
                      אימון אחרון
                    </TableHead>
                  )}
                  {monthKeys.map((month, i) => (
                    <TableHead
                      key={month}
                      colSpan={BRANCH_COLUMNS.length}
                      title={i === 0 ? "חודש הדוח" : undefined}
                      className={cn("border-s border-forest/10 text-center", i === 0 && "!font-bold !text-forest")}
                    >
                      {monthName(month)}
                    </TableHead>
                  ))}
                  <TableHead rowSpan={2} className="w-40 border-s border-forest/10">
                    הערה
                  </TableHead>
                  <TableHead rowSpan={2}>מאמן משוייך</TableHead>
                </TableRow>
                <TableRow>
                  {monthKeys.flatMap((month) =>
                    BRANCH_COLUMNS.map((branch, i) => (
                      <TableHead
                        key={`${month}-${branch.key}`}
                        className={cn(
                          "!h-7 !px-1 !ps-1 !pe-1 text-center !text-xs !font-normal",
                          i === 0 && "border-s border-forest/10",
                        )}
                      >
                        {branch.label}
                      </TableHead>
                    )),
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {keyed.map(({ key, ...row }) => (
                  <RetentionReportRow key={key} {...row} {...rowProps} />
                ))}
              </TableBody>
            </Table>
          </div>
          <RetentionCards>
            {keyed.map(({ key, ...row }) => (
              <RetentionReportCard key={key} {...row} {...rowProps} />
            ))}
          </RetentionCards>
        </>
      )}
    </div>
  );
}
