import { Suspense } from "react";
import type { PlayerPlans } from "@/features/plans/lib/actions/admin-plans";
import { israelToday } from "@/lib/utils/tasks";
import { planGroups } from "../lib/plan-rows";
import { CardSkeleton } from "./CardSkeleton";
import { PaymentsCard, PlanChangesCard } from "./PlanRecordCards";
import { PlanRowsCard, type PlanRowItem } from "./PlanRowsCard";
import { PlayerPlanCard } from "./PlayerPlanCard";

interface PlansTabProps {
  traineeId: string;
  plans: PlayerPlans;
  isAdmin: boolean;
  /** The branches the caller manages; an Admin manages every one. */
  managedBranchIds: readonly string[];
}

/**
 * The plans tab: the plan that counts now, the ones behind it and the past
 * ones, with the payments and the changes beside them. On a phone they are
 * one column, the payments right after the plans that are still ahead.
 */
export function PlansTab({ traineeId, plans: { row, history, receipts }, isAdmin, managedBranchIds }: PlansTabProps) {
  const manages = (branchId: string) => isAdmin || managedBranchIds.includes(branchId);
  const seesPayments = isAdmin || managedBranchIds.length > 0;
  const { next, addons, past } = planGroups(history, row?.plan.id ?? null, israelToday());
  const toItem = (entry: (typeof history)[number]): PlanRowItem => {
    const canManage = manages(entry.plan.branch_id);
    // The payments card, which a manager of the branch sees, holds the receipts.
    return { row: entry, canManage, receiptUrl: canManage ? null : (receipts[entry.plan.id] ?? null) };
  };
  const shownState = history.find((entry) => entry.plan.id === row?.plan.id)?.state ?? null;
  const planNames = Object.fromEntries(
    history.flatMap(({ plan }) => (plan.order_id && plan.product ? [[plan.order_id, plan.product.name_he]] : [])),
  );

  return (
    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-5">
      <div className="contents lg:flex lg:flex-col lg:gap-5">
        <PlayerPlanCard row={row} canManage={row !== null && manages(row.plan.branch_id)} />
        {next.length > 0 && <PlanRowsCard title="הבאים בתור" items={next.map(toItem)} behind={shownState} />}
        {addons.length > 0 && <PlanRowsCard title="תוספות" items={addons.map(toItem)} />}
        {past.length > 0 && <PlanRowsCard title="מסלולים קודמים" items={past.map(toItem)} className="order-2 lg:order-none" />}
      </div>
      <div className="contents lg:flex lg:flex-col lg:gap-5">
        {seesPayments && (
          <Suspense fallback={<CardSkeleton title="תשלומים" className="order-1 lg:order-none" />}>
            <PaymentsCard
              traineeId={traineeId}
              branchIds={isAdmin ? null : managedBranchIds}
              planNames={planNames}
              className="order-1 lg:order-none"
            />
          </Suspense>
        )}
        {history.length > 0 && (
          <Suspense fallback={<CardSkeleton title="שינויים במסלול" className="order-3 lg:order-none" />}>
            <PlanChangesCard
              traineeId={traineeId}
              plans={history.map(({ plan }) => ({ id: plan.id, name: plan.product?.name_he ?? "מסלול" }))}
              className="order-3 lg:order-none"
            />
          </Suspense>
        )}
      </div>
    </div>
  );
}
