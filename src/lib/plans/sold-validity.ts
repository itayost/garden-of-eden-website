import { orderManualTerms } from "./manual-card";

/**
 * The validity an order was sold on. The database stamps the product's days
 * on every new order (orders.sold_duration_days, trigger
 * orders_snapshot_validity), so a catalog change made while an order waits
 * to be paid, such as an unpaid Payment link, does not change what it buys.
 */
export function saleDurationDays(
  order: { sold_duration_days: number | null },
  product: { duration_days: number },
): number {
  return order.sold_duration_days ?? product.duration_days;
}

/**
 * The session count an order was sold on, stamped by the same trigger with
 * its validity. A Subscription or Term has none, so a stamped null is kept;
 * an order from before the stamp (no sold_duration_days) takes the product's.
 */
export function saleSessionsTotal(
  order: { sold_duration_days: number | null; sold_sessions_total: number | null },
  product: { sessions_total: number | null },
): number | null {
  return order.sold_duration_days != null ? order.sold_sessions_total : product.sessions_total;
}

/** An order as the signing page reads it: its product, typed terms and Plan. */
export interface SoldOrder {
  terms_sessions_total: number | null;
  terms_duration_days: number | null;
  sold_duration_days: number | null;
  product: { name_he: string; duration_days: number } | null;
  /** The Plan fulfillment made from it, once it has; at most one. */
  plans: { duration_days: number }[] | null;
}

/**
 * The validity a sale was made on, for the terms its parent signs: the Plan's
 * own days once fulfilled (ADR-0008), else the order's typed terms (a manual
 * Card), else the validity the order was created on. Null without a product,
 * so the terms keep their general line rather than state another plan's length.
 */
export function soldValidity(order: SoldOrder | null): { name_he: string; duration_days: number } | null {
  if (!order?.product) return null;
  const days =
    order.plans?.[0]?.duration_days ?? orderManualTerms(order)?.days ?? saleDurationDays(order, order.product);
  return { name_he: order.product.name_he, duration_days: days };
}
