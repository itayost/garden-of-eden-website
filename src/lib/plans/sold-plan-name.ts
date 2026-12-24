import { orderPlanName } from "./manual-card";

/** A Card paid in Arbox, whatever its size. */
export const ARBOX_CARD_NAME = "כרטיסייה מ-Arbox";

/**
 * How every screen names a sold Plan. A Card paid in Arbox carries no size:
 * Arbox reports only the sessions left on the night of the import, never how
 * many were sold, so a number there would read as the size the parent paid
 * for (owner, 2026-12-24). The balance shows its sessions. Anything else is
 * named by its order.
 */
export function soldPlanName(
  product: { name_he: string; kind: string },
  order: { payment_method: string | null; terms_sessions_total: number | null; terms_duration_days: number | null },
): string {
  return order.payment_method === "arbox" && product.kind === "session_card"
    ? ARBOX_CARD_NAME
    : orderPlanName(product.name_he, order);
}
