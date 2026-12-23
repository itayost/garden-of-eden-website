"use client";

import { useMemo, useState, type ComponentProps } from "react";
import { parseAsString, parseAsStringLiteral, useQueryState } from "nuqs";
import { ArrowRight } from "lucide-react";
import { FilterBar } from "@/components/admin/lists/FilterBar";
import { FilterChips } from "@/components/admin/lists/FilterChips";
import { LIST_CARD_CLASS } from "@/components/admin/lists/list-styles";
import { TopBarActions } from "@/components/layout/TopBarActions";
import { usePhonePanel } from "@/hooks/usePhonePanel";
import { BRANCH_FILTER_ALL } from "@/lib/admin/branch-filter";
import { cn } from "@/lib/utils";
import type { BranchOption } from "@/types/branches";
import { PLAN_STATUS_LABELS_HE } from "@/types/plans";
import { countPlansByStatus, searchPlanList, type PlanListRow } from "../../lib/plan-list";
import { NewTraineeSheet } from "../staff/NewTraineeSheet";
import { StaffPaymentSheet } from "../staff/StaffPaymentSheet";
import { PlanRecord } from "./PlanRecord";
import { planRowId, PLANS_PAGE_SIZE, PlansList } from "./PlansList";
import { PlansPhoneMenu, PlansTopLinks, type PlansLinksProps } from "./PlansTopBar";

const ALL = "all";
const STATUS_ORDER = ["ending_soon", "active", "expired", "cancelled"] as const;
const STATUS_FILTERS = [ALL, ...STATUS_ORDER] as const;

interface PlansScreenProps extends PlansLinksProps {
  /** Every plan of the branch asked for, sorted. */
  rows: PlanListRow[];
  branches: BranchOption[];
  /** The Israel day. */
  today: string;
  isAdmin: boolean;
  /** Left out where nothing is on sale. */
  sheet: Omit<ComponentProps<typeof NewTraineeSheet>, "isAdmin"> | null;
}

/** Who bought what and until when: the list, and the picked plan beside it (instead of it on a phone). */
export function PlansScreen({ rows, branches, today, isAdmin, sheet, ...links }: PlansScreenProps) {
  const [branch, setBranch] = useQueryState("branch", { shallow: false });
  const [status, setStatus] = useQueryState("status", parseAsStringLiteral(STATUS_FILTERS).withDefault(ALL));
  const [asked, setAsked] = useQueryState("plan", parseAsString);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [payFor, setPayFor] = useState<string | null>(null);

  const matching = useMemo(() => searchPlanList(rows, search), [rows, search]);
  const counts = countPlansByStatus(matching);
  const listed = status === ALL ? matching : matching.filter((row) => row.status === status);
  const shownPage = Math.min(page, Math.max(0, Math.ceil(listed.length / PLANS_PAGE_SIZE) - 1));

  // A plan that was asked for stays open when a filter leaves it out; with
  // none asked for, a computer shows the first of the page.
  const askedRow = rows.find((row) => row.profileId === asked) ?? null;
  const shown = askedRow ?? listed[shownPage * PLANS_PAGE_SIZE] ?? null;
  const panel = usePhonePanel(askedRow?.profileId ?? null, planRowId);
  const onPhoneList = cn(askedRow && "max-lg:hidden");
  const fromFirstPage = (apply: () => void) => {
    apply();
    setPage(0);
  };

  return (
    <div className="space-y-3 lg:space-y-5">
      <TopBarActions>
        <PlansTopLinks {...links} />
        {sheet && (
          <div className={onPhoneList}>
            <NewTraineeSheet {...sheet} isAdmin={isAdmin} />
          </div>
        )}
      </TopBarActions>

      <div className={onPhoneList}>
        <FilterBar
          search={search}
          onSearchChange={(value) => fromFirstPage(() => setSearch(value))}
          searchLabel="שם מתאמן או הורה"
          filters={
            branches.length > 1
              ? [
                  {
                    kind: "select",
                    key: "branch",
                    label: "סניף",
                    value: branch ?? BRANCH_FILTER_ALL,
                    all: BRANCH_FILTER_ALL,
                    options: [
                      { value: BRANCH_FILTER_ALL, label: "כל הסניפים" },
                      ...branches.map(({ id, nameHe }) => ({ value: id, label: nameHe })),
                    ],
                    onChange: (value) =>
                      fromFirstPage(() => void setBranch(value === BRANCH_FILTER_ALL ? null : value)),
                  },
                ]
              : []
          }
          resultLabel={`${listed.length} מסלולים`}
          after={<PlansPhoneMenu {...links} />}
          className="max-lg:flex-nowrap"
        />
      </div>

      <div className="items-start gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_330px] xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className={cn("space-y-3 lg:space-y-0", LIST_CARD_ON_COMPUTER, onPhoneList)}>
          <div className="lg:p-3.5 lg:pb-1.5">
            <FilterChips
              label="מצב המסלול"
              chips={[
                { key: ALL, label: "הכל", count: matching.length },
                ...STATUS_ORDER.map((key) => ({ key, label: PLAN_STATUS_LABELS_HE[key], count: counts[key] })),
              ]}
              picked={status}
              onPick={(key) => fromFirstPage(() => void setStatus(key))}
            />
          </div>
          <div className={cn(LIST_CARD_CLASS, "lg:rounded-none lg:border-0")}>
            <PlansList
              rows={listed}
              page={shownPage}
              onPageChange={setPage}
              shownId={shown?.profileId ?? null}
              today={today}
              onOpen={(row) => void setAsked(row.profileId, { history: "push" })}
              onPay={(row) => setPayFor(row.profileId)}
            />
          </div>
        </div>

        {shown && (
          <div ref={panel} className={cn("min-w-0 scroll-mt-20", !askedRow && "max-lg:hidden")}>
            <button
              type="button"
              onClick={() => void setAsked(null)}
              className="mb-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground lg:hidden"
            >
              <ArrowRight className="size-4" aria-hidden="true" />
              חזרה לרשימה
            </button>
            <PlanRecord key={shown.plan.id} row={shown} today={today} onPay={() => setPayFor(shown.profileId)} />
          </div>
        )}
      </div>

      {payFor && (
        <StaffPaymentSheet
          key={payFor}
          traineeId={payFor}
          isAdmin={isAdmin}
          open
          onOpenChange={(open) => !open && setPayFor(null)}
        />
      )}
    </div>
  );
}

/** On a computer the status pills sit inside the list's card; on a phone they stand above it. */
const LIST_CARD_ON_COMPUTER =
  "lg:overflow-hidden lg:rounded-2xl lg:border lg:border-forest/10 lg:bg-card";
