"use client";

import { useState } from "react";
import Link from "next/link";
import { parseAsInteger, parseAsString, useQueryState, useQueryStates } from "nuqs";
import { toast } from "sonner";
import { FilterBar, type ListFilter } from "@/components/admin/lists/FilterBar";
import { FilterChips, type FilterChip } from "@/components/admin/lists/FilterChips";
import {
  LIST_CARD_CLASS,
  LIST_EMPTY_CLASS,
  LIST_TABLE_CLASS,
  ROW_BUTTON_CLASS,
} from "@/components/admin/lists/list-styles";
import { SimpleTablePagination } from "@/components/admin/TablePagination";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { missingText } from "@/features/player-assessments/lib/missing-sections";
import {
  monthFromParams,
  monthKey,
  monthOptions,
  parseMonthKey,
} from "@/features/player-assessments/lib/month-param";
import { DayNumber, StateChip } from "@/features/player-page/components/PlayerCard";
import { useRemoteList } from "@/hooks/useRemoteList";
import { getAssessmentsByMonth, type AssessmentMonthResult } from "@/lib/actions/admin-assessments-month";
import { BRANCH_FILTER_ALL } from "@/lib/admin/branch-filter";
import { cn } from "@/lib/utils";
import { shortDate } from "@/lib/utils/iso-date";
import type { AssessmentMonthStatus } from "@/types/assessment";
import type { BranchOption } from "@/types/branches";
import type { Profile } from "@/types/database";
import { AgeGroupText } from "./AgeGroupText";
import { AssessmentDetailDialog } from "./AssessmentDetailDialog";
import { AssessmentsViewSwitch } from "./AssessmentsViewSwitch";
import { ageFilter, branchFilters } from "./list-filters";

const PAGE_SIZE = 20;

type StatusFilter = AssessmentMonthStatus | "all";

const STATUS_CHIP = {
  partial: { tone: "attention", label: "חלקי" },
  none: { tone: "neutral", label: "ללא מבדק" },
  full: { tone: "done", label: "מלא" },
} as const;

/** The query of one page of the month, as the server action takes it. */
export interface MonthQuery {
  month: number;
  year: number;
  search?: string;
  ageGroupId?: string;
  statusFilter: StatusFilter;
  branchId?: string;
  page: number;
  pageSize: number;
}

interface AssessmentsMonthViewProps {
  today: string;
  branches: BranchOption[];
  /** The server's answer to the address the page opened with. */
  initialData: AssessmentMonthResult | null;
}

const readMonth = async (query: MonthQuery) => {
  const result = await getAssessmentsByMonth(query);
  if (result.error) throw new Error("month read failed");
  return result;
};

/** Who had an assessment in a month, who has part of one and who has none. */
export function AssessmentsMonthView({ today, branches, initialData }: AssessmentsMonthViewProps) {
  const [params, setParams] = useQueryStates({ month: parseAsInteger, year: parseAsInteger });
  const [search, setSearch] = useQueryState("q", parseAsString.withDefault(""));
  const [age, setAge] = useQueryState("age", parseAsString.withDefault("all"));
  const [status, setStatus] = useQueryState("astatus", parseAsString.withDefault("all"));
  const [branch, setBranch] = useQueryState("branch", parseAsString.withDefault(BRANCH_FILTER_ALL));
  const [page, setPage] = useState(0);
  const [detailsOf, setDetailsOf] = useState<Profile | null>(null);

  const shown = monthFromParams(params.month, params.year, today);
  const picked: StatusFilter = status in STATUS_CHIP ? (status as AssessmentMonthStatus) : "all";

  const query: MonthQuery = {
    ...shown,
    search: search || undefined,
    ageGroupId: age !== "all" ? age : undefined,
    statusFilter: picked,
    branchId: branch !== BRANCH_FILTER_ALL ? branch : undefined,
    page,
    pageSize: PAGE_SIZE,
  };
  const { data, loading } = useRemoteList(query, readMonth, initialData, () => toast.error("שגיאה בטעינת הנתונים"));

  /** A new filter starts from the first page. */
  const fromStart = <T,>(set: (value: T) => unknown) => (value: T) => {
    void set(value);
    setPage(0);
  };

  const filters: ListFilter[] = [
    ageFilter(age, fromStart((value) => setAge(value === "all" ? null : value))),
    ...branchFilters(
      branches,
      branch,
      fromStart((value) => setBranch(value === BRANCH_FILTER_ALL ? null : value)),
    ),
  ];
  const chips: FilterChip<StatusFilter>[] = [
    { key: "all", label: "הכל", count: data && data.fullCount + data.partialCount + data.noneCount },
    { key: "partial", label: "חלקי", count: data?.partialCount },
    { key: "none", label: "ללא מבדק", count: data?.noneCount },
    { key: "full", label: "מלא", count: data?.fullCount },
  ];
  const detailsAssessment = detailsOf && data?.assessmentByUser[detailsOf.id];

  return (
    <div className="space-y-3 lg:space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <AssessmentsViewSwitch active="month" />
        <Select
          dir="rtl"
          value={monthKey(shown)}
          onValueChange={fromStart((key: string) => setParams(parseMonthKey(key)))}
        >
          <SelectTrigger
            aria-label="חודש"
            className="h-11 w-full rounded-xl border-forest/15 bg-card shadow-none data-[size=default]:h-11 lg:w-44"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="max-h-80">
            {monthOptions(today, shown).map(({ value, label }) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col-reverse gap-3 lg:flex-row lg:items-center lg:justify-between">
        <FilterChips
          label="סטטוס המבדק החודש"
          chips={chips}
          picked={picked}
          onPick={fromStart((key: StatusFilter) => setStatus(key === "all" ? null : key))}
        />
        <FilterBar
          search={search}
          onSearchChange={fromStart((value: string) => setSearch(value || null))}
          filters={filters}
          resultLabel={data ? `${data.total} שחקנים` : undefined}
        />
      </div>

      <div className={cn(LIST_CARD_CLASS, "transition-opacity", loading && data && "opacity-60")} aria-busy={loading}>
        {!data || data.profiles.length === 0 ? (
          <p className={LIST_EMPTY_CLASS}>{loading ? "טוען..." : "לא נמצאו שחקנים"}</p>
        ) : (
          <>
            <Table className={cn("hidden lg:table", LIST_TABLE_CLASS)}>
              <TableHeader>
                <TableRow>
                  <TableHead>שחקן</TableHead>
                  <TableHead>קבוצת גיל</TableHead>
                  <TableHead>מבדק החודש</TableHead>
                  <TableHead>סטטוס</TableHead>
                  <TableHead>מה חסר</TableHead>
                  <TableHead>
                    <span className="sr-only">פעולה</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.profiles.map((profile) => {
                  const assessment = data.assessmentByUser[profile.id];
                  const chip = STATUS_CHIP[data.statusByUser[profile.id]];
                  return (
                    <TableRow key={profile.id}>
                      <TableCell className="font-bold">
                        <PlayerLink profile={profile} />
                      </TableCell>
                      <TableCell>
                        <AgeGroupText profile={profile} />
                      </TableCell>
                      <TableCell>
                        {assessment ? <DayNumber>{shortDate(assessment.assessment_date)}</DayNumber> : "-"}
                      </TableCell>
                      <TableCell>
                        <StateChip tone={chip.tone}>{chip.label}</StateChip>
                      </TableCell>
                      <TableCell className="max-w-72 whitespace-normal">
                        {data.statusByUser[profile.id] === "partial" && (
                          <button
                            type="button"
                            onClick={() => setDetailsOf(profile)}
                            className="rounded text-start font-semibold underline decoration-forest/30 underline-offset-4 outline-none hover:decoration-forest focus-visible:ring-[3px] focus-visible:ring-ring"
                          >
                            {missingText(data.sectionsByUser[profile.id] ?? [])}
                          </button>
                        )}
                      </TableCell>
                      <TableCell className="text-end">
                        <RowAction profile={profile} data={data} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>

            <ul className="divide-y divide-forest/10 lg:hidden">
              {data.profiles.map((profile) => {
                const rowStatus = data.statusByUser[profile.id];
                const assessment = data.assessmentByUser[profile.id];
                const chip = STATUS_CHIP[rowStatus];
                return (
                  <li key={profile.id} className="flex items-center gap-3 px-3.5 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] font-bold">
                        <PlayerLink profile={profile} />
                        {rowStatus !== "none" && <StateChip tone={chip.tone}>{chip.label}</StateChip>}
                      </p>
                      <p className="mt-0.5 text-[13.5px] text-muted-foreground">
                        <AgeGroupText profile={profile} missing="בלי קבוצת גיל" />
                        {rowStatus !== "partial" && " · "}
                        {rowStatus === "partial" ? (
                          <button
                            type="button"
                            onClick={() => setDetailsOf(profile)}
                            className="block text-start underline decoration-forest/30 underline-offset-4"
                          >
                            חסר: {missingText(data.sectionsByUser[profile.id] ?? [])}
                          </button>
                        ) : assessment ? (
                          `נעשה ב-${shortDate(assessment.assessment_date)}`
                        ) : (
                          "עוד לא נעשה החודש"
                        )}
                      </p>
                    </div>
                    <RowAction profile={profile} data={data} />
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

      {detailsOf && detailsAssessment && (
        <AssessmentDetailDialog
          name={detailsOf.full_name || "ללא שם"}
          assessment={detailsAssessment}
          sections={data?.sectionsByUser[detailsOf.id] ?? []}
          onClose={() => setDetailsOf(null)}
        />
      )}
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

/** The one thing to do with the trainee this month. */
function RowAction({ profile, data }: { profile: Profile; data: AssessmentMonthResult }) {
  const assessment = data.assessmentByUser[profile.id];
  const base = `/admin/assessments/${profile.id}`;
  if (!assessment) {
    return (
      <Button asChild variant="secondary" className={ROW_BUTTON_CLASS}>
        <Link href={`${base}/new`}>מבדק חדש</Link>
      </Button>
    );
  }
  return data.statusByUser[profile.id] === "partial" ? (
    <Button asChild variant="secondary" className={ROW_BUTTON_CLASS}>
      <Link href={`${base}/${assessment.id}/edit`}>השלמה</Link>
    </Button>
  ) : (
    <Button asChild variant="outline" className={ROW_BUTTON_CLASS}>
      <Link href={base}>צפייה</Link>
    </Button>
  );
}
