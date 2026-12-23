"use client";

import { useEffect, useRef } from "react";
import { useQueryState } from "nuqs";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { branchFilters } from "@/components/admin/assessments/list-filters";
import { FilterBar, type ListFilter } from "@/components/admin/lists/FilterBar";
import { LIST_CARD_CLASS } from "@/components/admin/lists/list-styles";
import { SimpleTablePagination } from "@/components/admin/TablePagination";
import { Button } from "@/components/ui/button";
import { useRemoteList } from "@/hooks/useRemoteList";
import { BRANCH_FILTER_ALL } from "@/lib/admin/branch-filter";
import { POSITION_FILTER_ALL, positionFilterOptions } from "@/lib/admin/position-filter";
import { cn } from "@/lib/utils";
import { getSubmissionsAction } from "../lib/actions/submissions";
import type { Entry } from "../lib/entries";
import type { SubmissionTab } from "../lib/kinds";
import { openEntry } from "../lib/open-entry";
import { SUBMISSIONS_PAGE_SIZE as PAGE_SIZE, type PaginatedResult, type SubmissionFilters } from "../lib/types";
import { EntryList, entryRowId } from "./EntryList";
import { ExportButton } from "./ExportButton";
import { FormPanel } from "./FormPanel";
import { ReportPanel } from "./ReportPanel";
import { Steps } from "./Steps";
import type { SubmissionsScreenProps } from "./SubmissionsScreen";
import { FROM_THE_START, type SubmissionParams } from "./useSubmissionParams";

const onPhone = () => !window.matchMedia("(min-width: 1024px)").matches;

type SubmissionsTabProps = Omit<SubmissionsScreenProps, "firstPages"> & {
  tab: SubmissionTab;
  firstPage: PaginatedResult<Entry>;
  params: SubmissionParams[0];
  setParams: SubmissionParams[1];
};

/** One kind of form: the list, and the open one beside it (instead of it on a phone). */
export function SubmissionsTab({ tab, firstPage, params, setParams, branches, branchId, today }: SubmissionsTabProps) {
  const [, setBranch] = useQueryState("branch", { shallow: false });
  const reports = tab === "shift-reports";
  const filters: SubmissionFilters = {
    search: params.q || undefined,
    startDate: params.from || undefined,
    endDate: params.to || undefined,
    position: reports || params.position === POSITION_FILTER_ALL ? undefined : params.position,
    branchId,
  };
  const narrowed = Boolean(filters.search || filters.startDate || filters.endDate || filters.position);
  const page = Math.max(1, params.page);

  const { data, loading } = useRemoteList(
    { ...filters, page: page - 1, pageSize: PAGE_SIZE },
    (query) => getSubmissionsAction(tab, query),
    narrowed || page > 1 ? null : firstPage,
    () => toast.error("טעינת השאלונים נכשלה, נסו שוב"),
  );
  const entries = data?.items ?? [];
  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const { index, asked, place } = openEntry(
    entries.map((entry) => entry.id),
    params.form,
    { number: page, size: PAGE_SIZE, loading },
  );
  const shown = entries[index] ?? null;

  // On a phone the form takes the list's place: start at its top, and come back to its row.
  const panel = useRef<HTMLDivElement>(null);
  const askedId = asked ? (shown?.id ?? null) : null;
  const lastAsked = useRef(askedId);
  useEffect(() => {
    const before = lastAsked.current;
    lastAsked.current = askedId;
    if (before === askedId || !onPhone()) return;
    if (askedId) panel.current?.scrollIntoView({ block: "start" });
    else if (before) document.getElementById(entryRowId(before))?.scrollIntoView({ block: "center" });
  }, [askedId]);

  const narrow = (change: Parameters<typeof setParams>[0] & object) => void setParams({ ...change, ...FROM_THE_START });
  const step = (by: 1 | -1) => {
    const next = entries[index + by];
    void setParams(next ? { form: next.id } : { page: page + by, form: by === 1 ? "first" : "last" });
  };
  const hasPrevious = !loading && place > 1;
  const hasNext = !loading && place < total;

  const listFilters: ListFilter[] = [
    ...(reports
      ? []
      : [
          {
            kind: "select" as const,
            key: "position",
            label: "עמדה",
            value: params.position,
            all: POSITION_FILTER_ALL,
            options: positionFilterOptions,
            onChange: (position: string) => narrow({ position }),
          },
        ]),
    { kind: "date", key: "from", label: "מתאריך", value: params.from, onChange: (from) => narrow({ from }) },
    { kind: "date", key: "to", label: "עד תאריך", value: params.to, onChange: (to) => narrow({ to }) },
    ...(reports
      ? []
      : branchFilters(branches, branchId ?? BRANCH_FILTER_ALL, (value) => {
          void setParams(FROM_THE_START);
          void setBranch(value === BRANCH_FILTER_ALL ? null : value);
        })),
  ];
  const what = reports ? "דוחות" : "שאלונים";
  const exportButton = (className: string) => (
    <ExportButton tab={tab} filters={filters} total={total} today={today} className={className} />
  );

  return (
    <div className="space-y-3 lg:space-y-5">
      <div className={cn("flex items-center justify-between gap-2", asked && "max-lg:hidden")}>
        <FilterBar
          search={params.q}
          onSearchChange={(q) => narrow({ q })}
          searchLabel={reports ? "חיפוש לפי מאמן" : "חיפוש לפי שם"}
          filters={listFilters}
          resultLabel={`${total} ${what}`}
          className="flex-1"
        />
        {exportButton("hidden lg:inline-flex")}
      </div>

      <div
        className={cn("items-start gap-5 transition-opacity lg:grid lg:grid-cols-[350px_minmax(0,1fr)]", loading && "opacity-60")}
        aria-busy={loading}
      >
        <div className={cn("space-y-1", asked && "max-lg:hidden")}>
          <EntryList
            entries={entries}
            shownId={shown?.id ?? null}
            empty={!data && loading ? "טוען..." : narrowed ? `אין ${what} מתאימים לחיפוש` : `אין ${what} עדיין`}
            onOpen={(id) => void setParams({ form: id }, { history: params.form ? "replace" : "push" })}
          />
          <SimpleTablePagination
            totalItems={total}
            pageSize={PAGE_SIZE}
            currentPage={page - 1}
            onPageChange={(next) => void setParams({ page: next + 1, form: null })}
          />
          {exportButton("w-full lg:hidden")}
        </div>

        {shown && (
          <div ref={panel} className={cn("min-w-0 scroll-mt-20 max-lg:pb-20", !asked && "max-lg:hidden")}>
            <button
              type="button"
              onClick={() => void setParams({ form: null })}
              className="mb-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground lg:hidden"
            >
              <ArrowRight className="size-4" aria-hidden="true" />
              חזרה לרשימה
            </button>
            <div className={cn(LIST_CARD_CLASS, "p-4 lg:p-6")}>
              <EntryPanel
                entry={shown}
                actions={
                  <Steps place={place} total={total} onStep={step} previous={hasPrevious} next={hasNext} compact />
                }
              />
            </div>
            <Steps place={place} total={total} onStep={step} previous={hasPrevious} next={hasNext} />
          </div>
        )}
      </div>
      {page > pages && !loading && (
        <Button variant="outline" onClick={() => void setParams(FROM_THE_START)}>
          לתחילת הרשימה
        </Button>
      )}
    </div>
  );
}

function EntryPanel({ entry, actions }: { entry: Entry; actions: React.ReactNode }) {
  return entry.open.kind === "form" ? (
    <FormPanel view={entry.open.view} actions={actions} />
  ) : (
    <ReportPanel {...entry.open} actions={actions} />
  );
}
