import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getBranchScopeAction, verifyAdminOrTrainer } from "@/lib/actions/shared";
import { canManageBranches } from "@/lib/branches/branch-scope";
import { allowedBranches } from "@/lib/branches/resolve-branch";
import { isMorningConfigured } from "@/lib/morning/config";
import { onlinePaymentsOpen } from "@/lib/payments/online-payments";
import { staffCardEntryOpen } from "@/lib/payments/staff-card-entry";
import { israelToday } from "@/lib/utils/tasks";
import { listActiveBranchOptionsAction } from "@/features/branches/lib/actions/list-branches";
import { PlansScreen } from "@/features/plans/components/admin/PlansScreen";
import { listPlansAction } from "@/features/plans/lib/actions/admin-plans";
import { listSellableProductsAction } from "@/features/plans/lib/actions/staff-payment";
import { sortPlanList, toPlanListRow } from "@/features/plans/lib/plan-list";

export const metadata: Metadata = { title: "מסלולים | Garden of Eden" };

interface PageProps {
  searchParams: Promise<{ branch?: string }>;
}

export default async function AdminPlansPage({ searchParams }: PageProps) {
  const { error, profile } = await verifyAdminOrTrainer();
  if (error) redirect("/admin");
  const isAdmin = profile!.role === "admin";
  const scopeResult = await getBranchScopeAction();
  if ("error" in scopeResult) redirect("/admin");
  const { managedBranchIds, scope } = scopeResult.data;

  const { branch } = await searchParams;
  const [rows, allBranches, products] = await Promise.all([
    listPlansAction({ branchId: branch }),
    listActiveBranchOptionsAction(),
    listSellableProductsAction(),
  ]);
  const manages = (branchId: string) =>
    canManageBranches(isAdmin ? "admin" : "trainer", managedBranchIds, [branchId]);

  return (
    <>
      <h1 className="sr-only">מסלולים</h1>
      <PlansScreen
        rows={sortPlanList(rows.map((row) => toPlanListRow(row, manages(row.plan.branch_id))))}
        branches={allowedBranches(scope, allBranches)}
        today={israelToday()}
        isAdmin={isAdmin}
        showCatalog={isAdmin}
        showOrders={isAdmin || managedBranchIds.length > 0}
        sheet={
          products.length > 0
            ? {
                products,
                morningConfigured: isMorningConfigured(),
                cardLinksOpen: onlinePaymentsOpen(),
                cardEntryOpen: isAdmin && onlinePaymentsOpen() && staffCardEntryOpen(),
              }
            : null
        }
      />
    </>
  );
}
