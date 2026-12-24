import "server-only";

import { soldPlanName } from "@/lib/plans/sold-plan-name";
import { createAdminClient } from "@/lib/supabase/admin";
import type { OrderStatus, PaymentMethod } from "@/types/plans";
import { planChanges, playerPayments, type PlanChange, type PlayerPayments } from "./plan-records";

const name = (person: { full_name: string | null } | null) => person?.full_name ?? null;

/**
 * The trainee's payments, for an Admin (`branchIds` null) or a Branch manager
 * (the orders of the branches they manage). The page checks both the caller
 * and the trainee before it renders the card. `planNames` names an order's
 * Plan as every other screen does. Null when the read failed.
 */
export async function loadPlayerPayments(
  traineeId: string,
  branchIds: readonly string[] | null,
  planNames: Readonly<Record<string, string>>,
): Promise<PlayerPayments | null> {
  let query = createAdminClient()
    .from("orders")
    .select(
      "id, status, amount_ils, payment_method, installments, created_at, paid_at, arbox_purchased_on, morning_document_url, list_price_ils, discount_reason, payment_link_by, card_entered_by, terms_sessions_total, terms_duration_days, product:plan_products(name_he, kind), discounter:profiles!orders_discounted_by_fkey(full_name), refunds:plan_refunds!plan_refunds_order_id_fkey(amount_ils, created_at)",
    )
    .eq("profile_id", traineeId);
  if (branchIds !== null) query = query.in("branch_id", [...branchIds]);
  const { data, error } = await query;
  if (error) {
    console.error("loadPlayerPayments error:", error);
    return null;
  }
  return playerPayments(
    data.map((o) => ({
      id: o.id,
      status: o.status as OrderStatus,
      amountIls: Number(o.amount_ils),
      method: o.payment_method as PaymentMethod | null,
      installments: o.installments,
      planName: planNames[o.id] ?? (o.product ? soldPlanName(o.product, o) : "מסלול"),
      createdAt: o.created_at,
      paidAt: o.paid_at,
      arboxPurchasedOn: o.arbox_purchased_on,
      receiptUrl: o.morning_document_url,
      listPriceIls: o.list_price_ils === null ? null : Number(o.list_price_ils),
      discountReason: o.discount_reason,
      discountedBy: name(o.discounter),
      paymentLinkBy: o.payment_link_by,
      cardEnteredBy: o.card_entered_by,
      refunds: o.refunds.map((r) => ({ amountIls: Number(r.amount_ils), createdAt: r.created_at })),
    })),
  );
}

/** The early end's reason, which is kept only in the activity record. */
function endedEarlyFrom(metadata: unknown): { planId: string; reason: string | null } | null {
  if (typeof metadata !== "object" || metadata === null) return null;
  const { planId, reason } = metadata as Record<string, unknown>;
  return typeof planId === "string" ? { planId, reason: typeof reason === "string" ? reason : null } : null;
}

/** Every change staff made on these Plans, newest first. Null when a read failed. */
export async function loadPlanChanges(traineeId: string, planIds: readonly string[]): Promise<PlanChange[] | null> {
  if (planIds.length === 0) return [];
  const db = createAdminClient();
  const ids = [...planIds];
  const [adjustments, freezes, refunds, logs] = await Promise.all([
    db
      .from("plan_adjustments")
      .select("id, plan_id, sessions_before, sessions_after, ends_before, ends_after, reason, created_at, creator:profiles!plan_adjustments_created_by_fkey(full_name)")
      .in("plan_id", ids),
    db
      .from("plan_freezes")
      .select("id, plan_id, starts_on, ends_on, reason, created_at, ended_at, creator:profiles!plan_freezes_created_by_fkey(full_name), ender:profiles!plan_freezes_ended_by_fkey(full_name)")
      .in("plan_id", ids),
    db
      .from("plan_refunds")
      .select("id, plan_id, kind, reason, created_at, creator:profiles!plan_refunds_created_by_fkey(full_name)")
      .in("plan_id", ids),
    db
      .from("activity_logs")
      .select("id, actor_name, created_at, metadata")
      .eq("user_id", traineeId)
      .eq("action", "plan_ended_early"),
  ]);
  const error = adjustments.error ?? freezes.error ?? refunds.error ?? logs.error;
  if (error) {
    console.error("loadPlanChanges error:", error);
    return null;
  }
  return planChanges({
    adjustments: (adjustments.data ?? []).map((a) => ({
      id: a.id,
      planId: a.plan_id,
      sessionsBefore: a.sessions_before,
      sessionsAfter: a.sessions_after,
      endsBefore: a.ends_before,
      endsAfter: a.ends_after,
      reason: a.reason,
      by: name(a.creator),
      at: a.created_at,
    })),
    freezes: (freezes.data ?? []).map((f) => ({
      id: f.id,
      planId: f.plan_id,
      startsOn: f.starts_on,
      endsOn: f.ends_on,
      reason: f.reason,
      by: name(f.creator),
      at: f.created_at,
      endedAt: f.ended_at,
      endedBy: name(f.ender),
    })),
    undone: (refunds.data ?? []).map((r) => ({
      id: r.id,
      planId: r.plan_id,
      kind: r.kind,
      reason: r.reason,
      by: name(r.creator),
      at: r.created_at,
    })),
    endedEarly: (logs.data ?? []).flatMap((log) => {
      const ended = endedEarlyFrom(log.metadata);
      return ended ? [{ id: log.id, ...ended, by: log.actor_name, at: log.created_at }] : [];
    }),
  });
}
