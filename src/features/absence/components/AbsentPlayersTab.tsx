"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryState, parseAsString } from "nuqs";
import { FilterBar } from "@/components/admin/lists/FilterBar";
import { LIST_CARD_CLASS, LIST_EMPTY_CLASS, LIST_TABLE_CLASS } from "@/components/admin/lists/list-styles";
import { RetentionCards } from "@/components/admin/retention/RetentionCard";
import { RetentionLoadError } from "@/components/admin/retention/RetentionLoadError";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { RECENT_WINDOW_DAYS } from "@/lib/attendance/recent";
import { reportMonthOf } from "@/lib/retention/note-key";
import { cn } from "@/lib/utils";
import { ALL_BRANCHES, absentBranchCounts, inPickedBranch, settledBranch } from "../lib/branch-split";
import type { CallerAbsence } from "../lib/caller";
import { AbsentCard, AbsentRow } from "./AbsentPlayerRow";
import { ABSENT_AFTER_DAYS, ABSENT_SEARCH_PARAM } from "../lib/rules";

const FILTERS = [
  { value: "waiting", label: "ממתינים לשיחה" },
  { value: "all", label: "הכול" },
] as const;

type Filter = (typeof FILTERS)[number]["value"];

export const ABSENCE_RULE_TEXT = `שחקנים שהתאמנו ב-${RECENT_WINDOW_DAYS} הימים האחרונים ולא התאמנו ${ABSENT_AFTER_DAYS} יום, ביומן או ב-Arbox, בלי אימון שמור ובלי הקפאה. תיעוד שיחה אחרי האימון האחרון מוריד את השחקן מהמשימות בלוח. שום הודעה לא נשלחת לשחקן.`;

interface AbsentPlayersTabProps {
  readonly data: CallerAbsence | null;
  readonly error: string | null;
}

/** "לא מגיעים": players away two weeks, to call and document. */
export function AbsentPlayersTab({ data, error }: AbsentPlayersTabProps) {
  const router = useRouter();
  const [search, setSearch] = useQueryState(ABSENT_SEARCH_PARAM, parseAsString.withDefault(""));
  const [filter, setFilter] = useState<Filter>("waiting");
  const [pickedBranch, setPickedBranch] = useState<string>(ALL_BRANCHES);

  const byStatus = useMemo(
    () => (data?.players ?? []).filter((p) => filter === "all" || p.calledOn === null),
    [data, filter],
  );
  const branchCounts = useMemo(() => absentBranchCounts(byStatus, data?.branches ?? []), [byStatus, data]);
  const branch = settledBranch(pickedBranch, branchCounts);
  // A trainer of one branch has nothing to split: no filter and no column.
  const split = (data?.branches.length ?? 0) > 1;

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return byStatus.filter(
      (p) => inPickedBranch(p, branch) && (!needle || p.name.toLowerCase().includes(needle)),
    );
  }, [byStatus, search, branch]);

  if (error || !data) return <RetentionLoadError message={error ?? "לא הצלחנו לטעון את השחקנים שלא מגיעים"} />;

  const waiting = data.players.filter((p) => p.calledOn === null).length;
  const rowProps = {
    branches: split ? data.branches : null,
    reportMonth: reportMonthOf(data.today),
    onSaved: () => router.refresh(),
  };

  return (
    <div className="space-y-4">
      <FilterBar
        search={search}
        onSearchChange={(value) => setSearch(value || null)}
        filters={[
          {
            kind: "select",
            key: "status",
            label: "מי ברשימה",
            value: filter,
            all: "waiting",
            options: FILTERS.map((f) => ({
              value: f.value,
              label: `${f.label} (${f.value === "all" ? data.players.length : waiting})`,
            })),
            onChange: (value) => setFilter(FILTERS.find((f) => f.value === value)?.value ?? "waiting"),
          },
          ...(split
            ? [
                {
                  kind: "select" as const,
                  key: "branch",
                  label: "סניף",
                  value: branch,
                  all: ALL_BRANCHES,
                  options: [
                    { value: ALL_BRANCHES, label: `כל הסניפים (${byStatus.length})` },
                    ...branchCounts.map((b) => ({ value: b.id, label: `${b.name} (${b.count})` })),
                  ],
                  onChange: setPickedBranch,
                },
              ]
            : []),
        ]}
      />
      <p className="text-sm text-muted-foreground">{ABSENCE_RULE_TEXT}</p>
      {data.arboxFailed && (
        <p role="status" className="text-sm text-attention-ink">
          הכניסות מ-Arbox לא נטענו כרגע, לכן שחקנים שמחוברים ל-Arbox לא מופיעים ברשימה.
        </p>
      )}

      {rows.length === 0 ? (
        <p className={cn(LIST_CARD_CLASS, LIST_EMPTY_CLASS)}>
          {filter === "waiting" ? "אין שחקנים שמחכים לשיחה" : "אין כרגע שחקנים שלא מגיעים"}
        </p>
      ) : (
        <>
          <div className={cn(LIST_CARD_CLASS, "hidden xl:block")}>
            <Table className={LIST_TABLE_CLASS}>
              <TableHeader>
                <TableRow>
                  <TableHead>שחקן</TableHead>
                  {split && <TableHead>סניף</TableHead>}
                  <TableHead>אימון אחרון</TableHead>
                  <TableHead>מצב</TableHead>
                  <TableHead>שיחה</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((player) => (
                  <AbsentRow key={player.profileId} player={player} {...rowProps} />
                ))}
              </TableBody>
            </Table>
          </div>
          <RetentionCards>
            {rows.map((player) => (
              <AbsentCard key={player.profileId} player={player} {...rowProps} />
            ))}
          </RetentionCards>
        </>
      )}
    </div>
  );
}
