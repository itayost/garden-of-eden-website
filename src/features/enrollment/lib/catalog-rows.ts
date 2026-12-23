import { shownBlurb } from "@/lib/plans/blurb";
import { maxInstallmentsFor } from "@/lib/plans/installments";
import { periodFor } from "@/lib/plans/plan-period";
import type { PlanProduct } from "@/types/plans";

/** The period that belongs under the price rather than beside the plan's name. */
export const PER_MONTH = "לחודש";

export interface CatalogRow {
  blurb: string | null;
  /** Sessions and validity, or null when the price says "לחודש". */
  period: string | null;
  perMonth: boolean;
  /** "עד 3 תשלומים", or null for a plan paid at once. */
  installments: string | null;
}

/** "3 מפגשים" for a plan of 3 sessions, or the period itself: the row already says it. */
function repeatsPeriod(sentence: string, product: PlanProduct, period: string): boolean {
  if (sentence === period) return true;
  const count = /^(\d+) (?:אימונים|מפגשים)$/.exec(sentence);
  return count !== null && Number(count[1]) === product.sessions_total;
}

/** What one plan's row says under its name on /join. */
export function catalogRow(product: PlanProduct): CatalogRow {
  const period = periodFor(product);
  const perMonth = period === PER_MONTH;
  const kept = (shownBlurb(product.blurb_he) ?? "")
    .split(". ")
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence && !repeatsPeriod(sentence.replace(/\.$/, ""), product, period));
  const most = maxInstallmentsFor(product, { terms_sessions_total: null });
  return {
    blurb: kept.length > 0 ? kept.join(". ") : null,
    period: perMonth ? null : period,
    perMonth,
    installments: most > 1 ? `עד ${most} תשלומים` : null,
  };
}

export interface CatalogGroup {
  title: string;
  products: PlanProduct[];
}

/** Training plans first, Add-ons apart; a group with nothing on sale is left out. */
export function catalogGroups(products: readonly PlanProduct[]): CatalogGroup[] {
  return [
    { title: "מסלולי אימונים", products: products.filter((p) => p.kind !== "addon") },
    { title: "תוספות", products: products.filter((p) => p.kind === "addon") },
  ].filter((group) => group.products.length > 0);
}
