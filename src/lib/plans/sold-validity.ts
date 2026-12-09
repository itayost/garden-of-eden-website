import { orderManualTerms } from "./manual-card";

/** The order columns that say what it was sold on. */
export interface SaleOrder {
  terms_sessions_total: number | null;
  terms_duration_days: number | null;
  sold_duration_days: number | null;
  sold_sessions_total: number | null;
}

/**
 * What an order bought, the one rule for fulfillment and the signing page: a
 * manual Card's typed terms; else what its product was when the order was
 * created (orders.sold_duration_days and sold_sessions_total, stamped together
 * by the trigger orders_snapshot_validity, so a catalog change made while an
 * order waits to be paid does not change it; a stamped null session count is
 * a Subscription or Term); else, for an order from before the stamp, the
 * product as it is now.
 */
export function saleTerms(
  order: SaleOrder,
  product: { duration_days: number; sessions_total: number | null },
): { sessionsTotal: number | null; durationDays: number } {
  const manual = orderManualTerms(order);
  if (manual) return { sessionsTotal: manual.sessions, durationDays: manual.days };
  if (order.sold_duration_days != null) {
    return { sessionsTotal: order.sold_sessions_total, durationDays: order.sold_duration_days };
  }
  return { sessionsTotal: product.sessions_total, durationDays: product.duration_days };
}

/** An order as the signing page reads it: its product, sale terms and Plan. */
export interface SoldOrder extends SaleOrder {
  product: { name_he: string; duration_days: number; sessions_total: number | null } | null;
  /** The Plan fulfillment made from it, once it has; at most one. */
  plans: { duration_days: number }[] | null;
}

/**
 * The validity a sale was made on, for the terms its parent signs: the Plan's
 * own days once fulfilled (ADR-0008), else what the order bought. Null without
 * a product, so the terms keep their general line rather than state another
 * plan's length.
 */
export function soldValidity(order: SoldOrder | null): { name_he: string; duration_days: number } | null {
  if (!order?.product) return null;
  const days = order.plans?.[0]?.duration_days ?? saleTerms(order, order.product).durationDays;
  return { name_he: order.product.name_he, duration_days: days };
}
