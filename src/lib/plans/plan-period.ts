import type { PlanProduct } from "@/types/plans";

/** How long a plan runs: "בתוקף לחודש", "בתוקף 4 חודשים", "בתוקף 14 שבועות". */
export function validityLabel(days: number): string {
  if (days === 30) return "בתוקף לחודש";
  if (days % 30 === 0) return `בתוקף ${days / 30} חודשים`;
  return `בתוקף ${Math.round(days / 7)} שבועות`;
}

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
    return product.duration_days === 30 ? "לחודש" : validityLabel(product.duration_days);
  }
  return product.sessions_total !== null
    ? `${sessionsLabel(product.sessions_total)}, ${validityLabel(product.duration_days)}`
    : validityLabel(product.duration_days);
}
