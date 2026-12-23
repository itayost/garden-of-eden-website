"use client";

import { useMemo, useState } from "react";
import { useQueryState, parseAsString } from "nuqs";
import { FilterBar } from "@/components/admin/lists/FilterBar";
import { LIST_CARD_CLASS, LIST_EMPTY_CLASS, LIST_TABLE_CLASS } from "@/components/admin/lists/list-styles";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { LastTrainedData } from "@/features/absence/components/LastTrainedCell";
import { endingCounts, filterEnding, ENDING_FILTERS, type EndingFilter } from "@/features/finance/lib/ending-soon";
import type { TrainerOption } from "@/lib/actions/admin-trainers-list";
import { matchesPositionFilter, positionFilterOptions, POSITION_FILTER_ALL } from "@/lib/admin/position-filter";
import type { EndingRetention, EndingRetentionRow } from "@/lib/retention/ending-soon-load";
import { cn } from "@/lib/utils";
import type { NoteColor } from "@/lib/validations/churned-customers";
import { normalizePhoneIL } from "@/lib/validations/common";
import { ENDING_FILTER_LABELS, ENDING_RULE_TEXT, EXPIRED_RULE_TEXT, type EndingTabRow } from "./EndingSoonCells";
import { EndingSoonCard, EndingSoonRow } from "./EndingSoonRow";
import { RetentionCards } from "./RetentionCard";
import { RetentionLoadError } from "./RetentionLoadError";

export interface EndingRowProps {
  readonly trainers: TrainerOption[];
  readonly movedKeys: ReadonlySet<string>;
  readonly onSaveNote: (row: EndingRetentionRow, note: string, noteColor: NoteColor) => Promise<void>;
  readonly onAssignTrainer: (row: EndingRetentionRow, trainerId: string | null) => Promise<void>;
  readonly onMoveToChurned: (
    row: EndingRetentionRow,
    note: string,
    noteColor: NoteColor,
    assignedTrainerId: string | null,
  ) => Promise<void>;
  /** The "אימון אחרון" column; null hides it (the read failed). */
  readonly lastTrained: LastTrainedData | null;
}

interface EndingSoonTabProps extends EndingRowProps {
  readonly data: EndingRetention | null;
  readonly error: string | null;
  readonly traineePositions: Readonly<Record<string, string | null>>;
}

export function EndingSoonTab({ data, error, traineePositions, ...rowProps }: EndingSoonTabProps) {
  const [search, setSearch] = useQueryState("q", parseAsString.withDefault(""));
  const [position, setPosition] = useQueryState("position", parseAsString.withDefault(POSITION_FILTER_ALL));
  const [filter, setFilter] = useState<EndingFilter>("all");

  const counts = useMemo(() => (data ? endingCounts(data) : null), [data]);

  const matches = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return (row: EndingTabRow) => {
      if (needle && !row.traineeName.toLowerCase().includes(needle)) return false;
      const phone = normalizePhoneIL(row.ownPhone);
      return matchesPositionFilter(phone ? (traineePositions[phone] ?? null) : null, position);
    };
  }, [search, position, traineePositions]);

  if (error || !data || !counts) {
    return <RetentionLoadError message={error ?? "לא הצלחנו לטעון את המסתיימים בקרוב"} />;
  }

  const rows = filterEnding(data, filter).filter(matches);
  const expiredBelow = filter === "all" ? data.expired.filter(matches) : [];

  return (
    <div className="space-y-4">
      <FilterBar
        search={search}
        onSearchChange={(value) => setSearch(value || null)}
        filters={[
          {
            kind: "select",
            key: "ending",
            label: "מי ברשימה",
            value: filter,
            all: "all",
            options: ENDING_FILTERS.map((value) => ({
              value,
              label: `${ENDING_FILTER_LABELS[value]} (${counts[value]})`,
            })),
            onChange: (value) => setFilter(ENDING_FILTERS.find((f) => f === value) ?? "all"),
          },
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
      <p className="text-sm text-muted-foreground">{ENDING_RULE_TEXT}</p>

      {rows.length === 0 && expiredBelow.length === 0 && (
        <p className={cn(LIST_CARD_CLASS, LIST_EMPTY_CLASS)}>אין כרגע אף חניך ברשימה הזאת</p>
      )}
      {rows.length > 0 && <EndingList rows={rows} {...rowProps} />}
      {expiredBelow.length > 0 && (
        <section className="space-y-3 pt-3" aria-labelledby="ending-expired">
          <div className="flex flex-wrap items-baseline gap-x-3">
            <h2 id="ending-expired" className="text-[17px] font-bold">
              {ENDING_FILTER_LABELS.expired}{" "}
              <span className="font-medium tabular-nums text-muted-foreground">{expiredBelow.length}</span>
            </h2>
            <p className="text-sm text-muted-foreground">{EXPIRED_RULE_TEXT}</p>
          </div>
          <EndingList rows={expiredBelow} {...rowProps} />
        </section>
      )}
    </div>
  );
}

/** One list, as a table on a computer and as cards where the table does not fit. */
function EndingList({ rows, ...rowProps }: EndingRowProps & { rows: readonly EndingTabRow[] }) {
  return (
    <>
      <div className={cn(LIST_CARD_CLASS, "hidden xl:block")}>
        <Table className={cn(LIST_TABLE_CLASS, "[&_td]:!px-2.5 [&_td]:py-2.5 [&_th]:!px-2.5")}>
          <TableHeader>
            <TableRow>
              <TableHead>לקוח</TableHead>
              <TableHead>מסתיים</TableHead>
              <TableHead>איש קשר</TableHead>
              <TableHead>
                <span className="sr-only">שיחה והודעה</span>
              </TableHead>
              {rowProps.lastTrained && <TableHead>אימון אחרון</TableHead>}
              <TableHead className="w-44">הערה</TableHead>
              <TableHead>מאמן משוייך</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <EndingSoonRow key={row.profileId} row={row} {...rowProps} />
            ))}
          </TableBody>
        </Table>
      </div>
      <RetentionCards>
        {rows.map((row) => (
          <EndingSoonCard key={row.profileId} row={row} {...rowProps} />
        ))}
      </RetentionCards>
    </>
  );
}
