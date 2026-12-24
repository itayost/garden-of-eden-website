"use server";

import { revalidatePath } from "next/cache";
import { getBranchScopeAction, verifyAdmin, verifyAdminOrTrainer } from "@/lib/actions/shared";
import { verifyAdminOrBranchManager } from "@/lib/actions/shared/verify-branch-manager";
import { createAdminClient } from "@/lib/supabase/admin";
import { typedFrom } from "@/lib/supabase/helpers";
import { isValidUUID } from "@/lib/validations/common";
import { fulfillOrder } from "@/features/enrollment/lib/fulfillment";
import { notifyOrderFulfilled } from "@/features/enrollment/lib/notify";
import { issueOrderInvoice } from "@/features/enrollment/lib/invoice";
import { ORDERS_LIMIT } from "../order-list";
import type { MorningWebhookEvent, Order } from "@/types/plans";
import { soldPlanName } from "@/lib/plans/sold-plan-name";
import { REFUND_FLAG_PREFIX, withRefundFlagged } from "@/lib/payments/page-settlement";

/** Without the payment companies' raw answers, which no screen reads. */
export type AdminOrderRow = Omit<Order, "raw_webhook" | "provider_response"> & {
  productName: string;
  branchName: string;
  agreementId: string | null;
  /** The parent signed it: a staff sale's agreement exists before that. */
  agreementSigned: boolean;
  receivedByName: string | null;
  /** Who gave the Discount, for a sale below list price. */
  discountedByName: string | null;
  /** A Void or Refund whose Morning credit note number is not recorded yet. */
  refundAwaitingCreditNote: string | null;
};

type ActionResult = { success: true } | { error: string };

type Db = ReturnType<typeof createAdminClient>;

/** Admin, or Branch manager of the order's branch; null when allowed. */
async function denyUnlessManagesOrder(db: Db, orderId: string): Promise<string | null> {
  const { data: order } = (await typedFrom(db, "orders")
    .select("branch_id")
    .eq("id", orderId)
    .maybeSingle()) as { data: { branch_id: string } | null };
  if (!order) return "ההזמנה לא נמצאה";
  return verifyAdminOrBranchManager([order.branch_id]);
}

const ORDER_SELECT =
  "*, product:plan_products(name_he, kind), branch:branches(name_he), agreement:enrollment_agreements(id, signed_at), receiver:profiles!orders_received_by_fkey(full_name), discounter:profiles!orders_discounted_by_fkey(full_name), refunds:plan_refunds(id, credit_note_number)";

type OrderJoinRow = Order & {
  product: { name_he: string; kind: string } | null;
  branch: { name_he: string } | null;
  agreement: { id: string; signed_at: string | null }[] | null;
  receiver: { full_name: string | null } | null;
  discounter: { full_name: string | null } | null;
  refunds: { id: string; credit_note_number: string | null }[] | null;
};

function toAdminOrderRow({
  product,
  branch,
  agreement,
  receiver,
  discounter,
  refunds,
  // The providers' raw answers stay on the server: no screen shows them.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  raw_webhook,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  provider_response,
  ...order
}: OrderJoinRow): AdminOrderRow {
  return {
    ...order,
    branchName: branch?.name_he ?? "",
    amount_ils: Number(order.amount_ils),
    list_price_ils: order.list_price_ils == null ? null : Number(order.list_price_ils),
    discountedByName: discounter?.full_name ?? null,
    productName: product ? soldPlanName(product, order) : "",
    agreementId: agreement?.[0]?.id ?? null,
    agreementSigned: Boolean(agreement?.[0]?.signed_at),
    receivedByName: receiver?.full_name ?? null,
    // Only a receipt in Morning has something to credit.
    refundAwaitingCreditNote: order.morning_document_url
      ? (refunds ?? []).find((r) => r.credit_note_number === null)?.id ?? null
      : null,
  };
}

/**
 * The newest orders for an Admin; those of the managed branches for a Branch
 * manager. One branch's alone when `branchId` names one.
 */
export async function listOrdersAction(filter: { branchId?: string } = {}): Promise<AdminOrderRow[]> {
  const { error, profile } = await verifyAdminOrTrainer();
  if (error) return [];
  const asked = filter.branchId && isValidUUID(filter.branchId) ? filter.branchId : null;
  let branchIds: string[] | null = asked ? [asked] : null;
  if (profile!.role !== "admin") {
    const scope = await getBranchScopeAction();
    if ("error" in scope) return [];
    const managed = scope.data.managedBranchIds;
    branchIds = asked ? managed.filter((id) => id === asked) : managed;
    if (branchIds.length === 0) return [];
  }
  const db = createAdminClient();

  let recentQuery = typedFrom(db, "orders")
    .select(ORDER_SELECT)
    .order("created_at", { ascending: false })
    .limit(ORDERS_LIMIT);
  // A payment flagged for a refund in Pelecard stays listed however old it is.
  let flaggedQuery = typedFrom(db, "orders")
    .select(ORDER_SELECT)
    .like("fulfillment_error", `${REFUND_FLAG_PREFIX}%`)
    .limit(ORDERS_LIMIT);
  if (branchIds) {
    recentQuery = recentQuery.in("branch_id", branchIds);
    flaggedQuery = flaggedQuery.in("branch_id", branchIds);
  }
  const [recent, flagged] = (await Promise.all([recentQuery, flaggedQuery])) as [ListResult, ListResult];
  if (recent.error) console.error("[admin-orders] list failed:", recent.error.message);
  if (flagged.error) console.error("[admin-orders] refund-flag list failed:", flagged.error.message);
  return withRefundFlagged(recent.data ?? [], flagged.data ?? []).map(toAdminOrderRow);
}

type ListResult = { data: OrderJoinRow[] | null; error: { message: string } | null };

/** Every sale below list price, newest first and also those older than the list: Admins only. */
export async function listDiscountedOrdersAction(filter: { branchId?: string } = {}): Promise<AdminOrderRow[]> {
  const { error } = await verifyAdmin();
  if (error) return [];
  let query = typedFrom(createAdminClient(), "orders")
    .select(ORDER_SELECT)
    .not("list_price_ils", "is", null)
    .order("created_at", { ascending: false })
    .limit(ORDERS_LIMIT);
  if (filter.branchId && isValidUUID(filter.branchId)) query = query.eq("branch_id", filter.branchId);
  const { data, error: readError } = (await query) as ListResult;
  if (readError) console.error("[admin-orders] discounts list failed:", readError.message);
  return (data ?? []).map(toAdminOrderRow);
}

/** Re-runs fulfillment for a paid order that failed; every step is idempotent. */
export async function retryFulfillmentAction(orderId: string): Promise<ActionResult> {
  const { error: authError } = await verifyAdminOrTrainer();
  if (authError) return { error: authError };
  if (!isValidUUID(orderId)) return { error: "מזהה הזמנה לא תקין" };

  const db = createAdminClient();
  const denied = await denyUnlessManagesOrder(db, orderId);
  if (denied) return { error: denied };
  const { data: before } = (await typedFrom(db, "orders")
    .select("fulfilled_at, payment_method")
    .eq("id", orderId)
    .maybeSingle()) as { data: { fulfilled_at: string | null; payment_method: string | null } | null };
  if (before?.fulfilled_at) return { error: "ההזמנה כבר טופלה" };
  // A retry writes the product's terms and messages the parent; neither is
  // right for a plan paid in Arbox. Staff record it again from the trainee.
  if (before?.payment_method === "arbox") return { error: "הזמנה מ-Arbox: רשמו אותה מחדש מדף המתאמן" };

  const result = await fulfillOrder(db, orderId);
  if (!result.ok) return { error: result.error };
  await notifyOrderFulfilled(db, orderId);
  revalidatePath("/admin/orders");
  revalidatePath("/admin/plans");
  return { success: true };
}

/** Issues (or re-issues after a failure) the Morning receipt for a paid order. */
export async function issueInvoiceAction(orderId: string): Promise<ActionResult & { url?: string | null }> {
  const { error: authError, user, profile } = await verifyAdminOrTrainer();
  if (authError) return { error: authError };
  if (!isValidUUID(orderId)) return { error: "מזהה הזמנה לא תקין" };

  const db = createAdminClient();
  const denied = await denyUnlessManagesOrder(db, orderId);
  if (denied) return { error: denied };
  const outcome = await issueOrderInvoice(db, orderId, {
    id: user!.id,
    name: profile?.full_name ?? null,
  });
  if (!outcome.ok) return { error: outcome.skipped ? "Morning אינו מוגדר עדיין" : `החשבונית לא הופקה: ${outcome.error}` };
  revalidatePath("/admin/orders");
  revalidatePath("/admin/plans");
  return { success: true, url: outcome.url };
}

/** Deliveries that carried no order we know: money to chase by hand. */
export async function listUnassignedWebhookEventsAction(): Promise<MorningWebhookEvent[]> {
  const { error } = await verifyAdmin();
  if (error) return [];
  const { data } = (await typedFrom(createAdminClient(), "morning_webhook_events")
    .select("*")
    .not("error", "is", null)
    .order("received_at", { ascending: false })
    .limit(50)) as { data: MorningWebhookEvent[] | null };
  return data ?? [];
}
