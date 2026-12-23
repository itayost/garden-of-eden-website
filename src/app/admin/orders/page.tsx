import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getBranchScopeAction, verifyAdminOrTrainer } from "@/lib/actions/shared";
import { israelToday } from "@/lib/utils/tasks";
import { listActiveBranchOptionsAction } from "@/features/branches/lib/actions/list-branches";
import { OrdersScreen } from "@/features/plans/components/admin/OrdersScreen";
import {
  listDiscountedOrdersAction,
  listOrdersAction,
  listUnassignedWebhookEventsAction,
} from "@/features/plans/lib/actions/admin-orders";
import { ORDERS_LIMIT } from "@/features/plans/lib/order-list";

export const metadata: Metadata = { title: "הזמנות | Garden of Eden" };

interface PageProps {
  searchParams: Promise<{ branch?: string }>;
}

export default async function AdminOrdersPage({ searchParams }: PageProps) {
  // Admins and Branch managers; a Branch manager sees their branches' orders.
  const { error, profile } = await verifyAdminOrTrainer();
  if (error) redirect("/admin");
  const isAdmin = profile!.role === "admin";
  const scope = await getBranchScopeAction();
  if ("error" in scope) redirect("/admin");
  const { managedBranchIds } = scope.data;
  if (!isAdmin && managedBranchIds.length === 0) redirect("/admin");

  const { branch } = await searchParams;
  const [orders, allBranches, events, discounted] = await Promise.all([
    listOrdersAction({ branchId: branch }),
    listActiveBranchOptionsAction(),
    // Unassigned Morning deliveries carry no branch: Admins only.
    isAdmin ? listUnassignedWebhookEventsAction() : Promise.resolve([]),
    isAdmin ? listDiscountedOrdersAction({ branchId: branch }) : Promise.resolve(null),
  ]);

  return (
    <>
      <h1 className="sr-only">הזמנות</h1>
      <OrdersScreen
        orders={orders}
        // A Branch manager's discounts are those among the orders listed.
        discounted={discounted ?? orders.filter((order) => order.list_price_ils !== null)}
        events={events}
        branches={isAdmin ? allBranches : allBranches.filter(({ id }) => managedBranchIds.includes(id))}
        today={israelToday()}
        limit={ORDERS_LIMIT}
      />
    </>
  );
}
