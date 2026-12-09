import { sessionsLabel } from "@/lib/plans/plan-period";
import { validFor } from "@/lib/plans/validity";
import type { PlanProduct } from "@/types/plans";

/**
 * The words on a landing page's price cards, for every branch. Slugs are
 * unique across branches (plan_products.slug), so one table serves all of
 * them. A product not listed here falls back to its database fields.
 * A card that names its session count takes it from the product ("3 אימונים"),
 * so it never names a count the catalog does not sell. No line names a price
 * per session (owner, 2026-12-09).
 */
type Lines = readonly string[] | ((sessions: string) => readonly string[]);

const FEATURES_BY_SLUG: Record<string, Lines> = {
  // קריית אתא
  monthly: ["2 אימונים בשבוע", "ללא התחייבות: חידוש חודש בחודש מקישור בוואטסאפ", "מעקב התקדמות באפליקציה"],
  intro_pack: (sessions) => [`${sessions} להיכרות`, "לשחקן חדש בלבד, פעם אחת", "בלי התחייבות להמשך"],
  card_10: (sessions) => [sessions, "מתאים ללו\"ז משתנה", "האימונים נרשמים אוטומטית מהנוכחות"],
  card_20: (sessions) => [sessions, "הכרטיסייה המשתלמת ביותר", "מתאים לשחקן שמתאמן פעמיים בשבוע"],
  term_4_months: ["4 חודשי אימונים", "מסלול המתקדמים המלא", "מעקב התקדמות ומבדקים"],
  addon_monthly: ["מפגש מנטלי, תזונה או טקטי מדי חודש", "משלים כל מסלול אימונים", "ללא התחייבות"],
  addon_single: ["מפגש אחד עם איש המקצוע", "מנטלי, תזונה או טקטי", "נקבע מול הצוות אחרי הרכישה"],
  // חיפה, in the wording of the branch's poster
  haifa_twice_weekly: ["כדורגל", "כוח ואתלטיקה", "מעטפת תזונתית", "מנטלית וטקטית"],
  haifa_once_weekly: ["כדורגל", "כוח ואתלטיקה", "מעטפת תזונתית", "מנטלית וטקטית"],
  haifa_intro: (sessions) => [sessions, "היכרות עם השיטה ועם המאמנים", "לשחקן חדש בלבד, פעם אחת"],
  haifa_unlimited: ["אימונים ללא הגבלה", "כדורגל", "כוח ואתלטיקה", "מעטפת תזונתית ומנטלית"],
};

export function featuresFor(product: PlanProduct): readonly string[] {
  const listed = FEATURES_BY_SLUG[product.slug];
  const gift = product.gift_he ? [`מתנה: ${product.gift_he}`] : [];
  const sessions = product.sessions_total === null ? null : sessionsLabel(product.sessions_total);
  if (typeof listed === "function") return [...(sessions ? listed(sessions) : []), ...gift];
  if (listed) return [...listed, ...gift];
  return [...(sessions ? [sessions] : []), validFor(product.duration_days), ...gift];
}
