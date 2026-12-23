"use client";

import { useState } from "react";
import Link from "next/link";
import { parseAsString, useQueryState } from "nuqs";
import { toast } from "sonner";
import { FilterBar, type ListFilter } from "@/components/admin/lists/FilterBar";
import {
  LIST_CARD_CLASS,
  LIST_EMPTY_CLASS,
  LIST_TABLE_CLASS,
  ROW_BUTTON_CLASS,
} from "@/components/admin/lists/list-styles";
import { SimpleTablePagination } from "@/components/admin/TablePagination";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DayNumber } from "@/features/player-page/components/PlayerCard";
import { useRemoteList } from "@/hooks/useRemoteList";
import { getAssessmentsPaginated, type AssessmentsPaginatedResult } from "@/lib/actions/admin-assessments-list";
import { BRANCH_FILTER_ALL } from "@/lib/admin/branch-filter";
import { POSITION_FILTER_ALL, positionFilterOptions } from "@/lib/admin/position-filter";
import { cn } from "@/lib/utils";
import { shortDateIn } from "@/lib/utils/iso-date";
import { ASSESSMENT_SECTIONS, getAssessmentCompleteness } from "@/types/assessment";
import type { PlayerAssessment } from "@/types/assessment";
import type { BranchOption } from "@/types/branches";
import type { Profile } from "@/types/database";
import { AgeGroupText } from "./AgeGroupText";
import { AssessmentsViewSwitch } from "./AssessmentsViewSwitch";
import { ageFilter, branchFilters } from "./list-filters";

const PAGE_SIZE = 20;
const TEST_FILTER_ALL = "all";

interface AssessmentsTableProps {
  today: string;
  branches: BranchOption[];
  /** The server's answer to the address the page opened with. */
  initialData: AssessmentsPaginatedResult;
}

/** Every trainee, with how many assessments they have and the last one. */
export function AssessmentsTable({ today, branches, initialData }: AssessmentsTableProps) {
  const [search, setSearch] = useQueryState("q", parseAsString.withDefault(""));
  const [age, setAge] = useQueryState("age", parseAsString.withDefault("all"));
  const [position, setPosition] = useQueryState("position", parseAsString.withDefault(POSITION_FILTER_ALL));
  const [test, setTest] = useQueryState("test", parseAsString.withDefault(TEST_FILTER_ALL));
  const [branch, setBranch] = useQueryState("branch", parseAsString.withDefault(BRANCH_FILTER_ALL));
  const [page, setPage] = useState(0);

  const query = {
    page,
    pageSize: PAGE_SIZE,
    search: search || undefined,
    ageGroupId: age !== "all" ? age : undefined,
    position: position !== POSITION_FILTER_ALL ? position : undefined,
    test: ASSESSMENT_SECTIONS.find((section) => section.key === test)?.key,
    branchId: branch !== BRANCH_FILTER_ALL ? branch : undefined,
  };
  const { data, loading } = useRemoteList(query, getAssessmentsPaginated, initialData, () =>
    toast.error("שגיאה בטעינת הנתונים"),
  );
  if (!data) return null;

  /** A new filter starts from the first page; the "all" value leaves the address. */
  const pick = (set: (value: string | null) => unknown, all: string) => (value: string) => {
    void set(value === all ? null : value);
    setPage(0);
  };
  const filters: ListFilter[] = [
    ageFilter(age, pick(setAge, "all")),
    {
      kind: "select",
      key: "position",
      label: "עמדה",
      value: position,
      all: POSITION_FILTER_ALL,
      options: positionFilterOptions,
      onChange: pick(setPosition, POSITION_FILTER_ALL),
    },
    {
      kind: "select",
      key: "test",
      label: "סוג מבדק",
      value: test,
      all: TEST_FILTER_ALL,
      options: [
        { value: TEST_FILTER_ALL, label: "כל המבדקים" },
        ...ASSESSMENT_SECTIONS.map((section) => ({ value: section.key, label: section.title })),
      ],
      onChange: pick(setTest, TEST_FILTER_ALL),
    },
    ...branchFilters(branches, branch, pick(setBranch, BRANCH_FILTER_ALL)),
  ];
  // The totals are of everyone the viewer sees, so a narrowed list does not show them.
  const narrowed = Boolean(query.search || query.ageGroupId || query.position || query.test);

  return (
    <div className="space-y-3 lg:space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <AssessmentsViewSwitch active="all" />
        <FilterBar
          search={search}
          onSearchChange={pick(setSearch, "")}
          filters={filters}
          resultLabel={`${data.total} שחקנים`}
        />
      </div>
      {!narrowed && data.total > 0 && (
        <p className="text-sm text-muted-foreground">
          {data.total} שחקנים, {data.traineesWithAssessments} עם מבדק (
          {Math.round((data.traineesWithAssessments / data.total) * 100)}%), {data.totalAssessments} מבדקים
        </p>
      )}

      <div className={cn(LIST_CARD_CLASS, "transition-opacity", loading && "opacity-60")} aria-busy={loading}>
        {data.profiles.length === 0 ? (
          <p className={LIST_EMPTY_CLASS}>{narrowed ? "לא נמצאו שחקנים מתאימים" : "אין שחקנים רשומים"}</p>
        ) : (
          <>
            <Table className={cn("hidden lg:table", LIST_TABLE_CLASS)}>
              <TableHeader>
                <TableRow>
                  <TableHead>שחקן</TableHead>
                  <TableHead>קבוצת גיל</TableHead>
                  <TableHead>מבדקים</TableHead>
                  <TableHead>אחרון</TableHead>
                  <TableHead>שלמות</TableHead>
                  <TableHead>
                    <span className="sr-only">פעולה</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.profiles.map((profile) => {
                  const mine = data.assessmentsByUser[profile.id] ?? [];
                  return (
                    <TableRow key={profile.id}>
                      <TableCell className="font-bold">
                        <PlayerLink profile={profile} />
                      </TableCell>
                      <TableCell>
                        <AgeGroupText profile={profile} />
                      </TableCell>
                      <TableCell className="tabular-nums">{mine.length}</TableCell>
                      <TableCell>
                        {mine[0] ? <DayNumber>{shortDateIn(mine[0].assessment_date, today)}</DayNumber> : "-"}
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {mine[0] ? `${getAssessmentCompleteness(mine[0])}%` : "-"}
                      </TableCell>
                      <TableCell className="text-end">
                        <RowAction profile={profile} latest={mine[0]} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>

            <ul className="divide-y divide-forest/10 lg:hidden">
              {data.profiles.map((profile) => {
                const mine = data.assessmentsByUser[profile.id] ?? [];
                return (
                  <li key={profile.id} className="flex items-center gap-3 px-3.5 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] font-bold">
                        <PlayerLink profile={profile} />
                      </p>
                      <p className="mt-0.5 text-[13.5px] text-muted-foreground">
                        <AgeGroupText profile={profile} missing="בלי קבוצת גיל" />
                        {" · "}
                        {mine[0]
                          ? `${mine.length === 1 ? "מבדק אחד" : `${mine.length} מבדקים`}, אחרון ב-${shortDateIn(mine[0].assessment_date, today)} (${getAssessmentCompleteness(mine[0])}%)`
                          : "אין מבדקים"}
                      </p>
                    </div>
                    <RowAction profile={profile} latest={mine[0]} />
                  </li>
                );
              })}
            </ul>

            <div className="border-t border-forest/10 px-2 empty:hidden">
              <SimpleTablePagination
                totalItems={data.total}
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

function PlayerLink({ profile }: { profile: Profile }) {
  return (
    <Link href={`/admin/assessments/${profile.id}`} className="underline-offset-4 hover:underline">
      {profile.full_name || "ללא שם"}
    </Link>
  );
}

/** Finishing the last assessment comes before starting another. */
function RowAction({ profile, latest }: { profile: Profile; latest: PlayerAssessment | undefined }) {
  const base = `/admin/assessments/${profile.id}`;
  const unfinished = latest !== undefined && getAssessmentCompleteness(latest) < 100;
  return (
    <Button asChild variant="secondary" className={ROW_BUTTON_CLASS}>
      <Link href={unfinished ? `${base}/${latest.id}/edit` : `${base}/new`}>
        {unfinished ? "השלמה" : "מבדק חדש"}
      </Link>
    </Button>
  );
}
