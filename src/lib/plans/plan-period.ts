import type { PlanProduct } from "@/types/plans";
import { validFor } from "./validity";

/** "אימון אחד" or "N אימונים". */
export function sessionsLabel(sessions: number): string {
  return sessions === 1 ? "אימון אחד" : `${sessions} אימונים`;
}

/** The line under a plan's price, on the landing cards, /join and the staff picker. */
export function periodFor(product: PlanProduct): string {
  if (product.kind === "addon" && product.sessions_total !== null) {
    return product.sessions_total === 1 ? "מפגש אחד" : `${product.sessions_total} מפגשים`;
  }
  if (product.kind === "subscription" || product.kind === "addon") {
    return product.duration_days === 30 ? "לחודש" : validFor(product.duration_days);
  }
  return product.sessions_total !== null
    ? `${sessionsLabel(product.sessions_total)}, ${validFor(product.duration_days)}`
    : validFor(product.duration_days);
}
