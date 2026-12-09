import type { PlanProduct } from "@/types/plans";

/**
 * The words on a landing page's price cards, for every branch. Slugs are
 * unique across branches (plan_products.slug), so one table serves all of
 * them. A product not listed here falls back to its database fields.
 * SESSIONS stands for the product's own session count ("3 אימונים"), so a
 * card never names a count the catalog does not sell. No line names a price
 * per session (owner, 2026-12-09).
 */
const SESSIONS = "{sessions}";

const FEATURES_BY_SLUG: Record<string, readonly string[]> = {
  // קריית אתא
  monthly: ["2 אימונים בשבוע", "ללא התחייבות: חידוש חודש בחודש מקישור בוואטסאפ", "מעקב התקדמות באפליקציה"],
  intro_pack: [`${SESSIONS} להיכרות`, "לשחקן חדש בלבד, פעם אחת", "בלי התחייבות להמשך"],
  card_10: [SESSIONS, "מתאים ללו\"ז משתנה", "האימונים נרשמים אוטומטית מהנוכחות"],
  card_20: [SESSIONS, "הכרטיסייה המשתלמת ביותר", "מתאים לשחקן שמתאמן פעמיים בשבוע"],
  term_4_months: ["4 חודשי אימונים", "מסלול המתקדמים המלא", "מעקב התקדמות ומבדקים"],
  addon_monthly: ["מפגש מנטלי, תזונה או טקטי מדי חודש", "משלים כל מסלול אימונים", "ללא התחייבות"],
  addon_single: ["מפגש אחד עם איש המקצוע", "מנטלי, תזונה או טקטי", "נקבע מול הצוות אחרי הרכישה"],
  // חיפה, in the wording of the branch's poster
  haifa_twice_weekly: ["כדורגל", "כוח ואתלטיקה", "מעטפת תזונתית", "מנטלית וטקטית"],
  haifa_once_weekly: ["כדורגל", "כוח ואתלטיקה", "מעטפת תזונתית", "מנטלית וטקטית"],
  haifa_intro: [SESSIONS, "היכרות עם השיטה ועם המאמנים", "לשחקן חדש בלבד, פעם אחת"],
  haifa_unlimited: ["אימונים ללא הגבלה", "כדורגל", "כוח ואתלטיקה", "מעטפת תזונתית ומנטלית"],
};

function weeksLabel(days: number): string {
  const weeks = Math.round(days / 7);
  if (days === 30) return "בתוקף לחודש";
  if (days % 30 === 0) return `בתוקף ${days / 30} חודשים`;
  return `בתוקף ${weeks} שבועות`;
}

function sessionsLabel(sessions: number): string {
  return sessions === 1 ? "אימון אחד" : `${sessions} אימונים`;
}

export function featuresFor(product: PlanProduct): readonly string[] {
  const listed = FEATURES_BY_SLUG[product.slug];
  const gift = product.gift_he ? [`מתנה: ${product.gift_he}`] : [];
  const sessions = product.sessions_total === null ? null : sessionsLabel(product.sessions_total);
  if (listed) {
    const lines = listed.flatMap((line) =>
      line.includes(SESSIONS) ? (sessions ? [line.replace(SESSIONS, sessions)] : []) : [line],
    );
    return [...lines, ...gift];
  }
  return [...(sessions ? [sessions] : []), weeksLabel(product.duration_days), ...gift];
}

export function periodFor(product: PlanProduct): string {
  if (product.kind === "addon" && product.sessions_total !== null) {
    return product.sessions_total === 1 ? "מפגש אחד" : `${product.sessions_total} מפגשים`;
  }
  if (product.kind === "subscription" || product.kind === "addon") {
    return product.duration_days === 30 ? "לחודש" : weeksLabel(product.duration_days);
  }
  return product.sessions_total !== null
    ? `${sessionsLabel(product.sessions_total)}, ${weeksLabel(product.duration_days)}`
    : weeksLabel(product.duration_days);
}
