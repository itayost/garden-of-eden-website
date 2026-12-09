import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { ValidityProduct } from "../../../../content/terms";

/**
 * The validity a staff sale was sold on, for the terms its parent signs later:
 * the Plan's own days once fulfilled (ADR-0008, so a later catalog change
 * does not show), else the order's typed terms (a manual Card), else the
 * product's days now. Null when the order or its product cannot be read, so
 * the terms keep their general line rather than state another plan's length.
 */
export async function loadSoldValidity(db: SupabaseClient, orderId: string): Promise<ValidityProduct | null> {
  const [{ data: order }, { data: plan }] = await Promise.all([
    db
      .from("orders")
      .select("terms_duration_days, product:plan_products(name_he, duration_days)")
      .eq("id", orderId)
      .maybeSingle(),
    db.from("trainee_plans").select("duration_days").eq("order_id", orderId).limit(1).maybeSingle(),
  ]);
  const row = order as
    | { terms_duration_days: number | null; product: { name_he: string; duration_days: number } | null }
    | null;
  if (!row?.product) return null;
  const days =
    (plan as { duration_days: number | null } | null)?.duration_days ??
    row.terms_duration_days ??
    row.product.duration_days;
  return { name_he: row.product.name_he, duration_days: days };
}
