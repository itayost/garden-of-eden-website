import { isTrainingNow, type CourseAccessContext, type CourseViewer } from "@/features/course/lib/course-access-rule";
import { shortDateIn } from "@/lib/utils/iso-date";
import { resolveAccessTier, type AccessFacts, type AccessTier } from "./course-access";

/** What a trainee can reach, in words for staff. */
export interface AccessStatus {
  /** What is open. */
  state: string;
  /** An admin decided it, not Arbox or the plans. */
  manual: boolean;
  why: string;
}

export const APP_ACCESS_LABELS: Readonly<Record<AccessTier, string>> = {
  full: "הכל פתוח",
  course_only: "רק הקורס הדיגיטלי",
};

/** What Arbox says he paid for, which is what decides when no admin did. */
function arboxReason(facts: AccessFacts, linked: boolean): string {
  if (facts.arboxPaidTraining) {
    return facts.arboxBoughtCourse ? "שילם על אימונים וקנה את הקורס הדיגיטלי" : "שילם על אימונים";
  }
  if (facts.arboxBoughtCourse) return "קנה את הקורס הדיגיטלי, לא שילם על אימונים";
  return linked ? "אין תשלום על אימונים או קורס" : "לא מקושר ל-Arbox";
}

/** What Arbox alone would open, for the "by Arbox" choice. */
export function arboxAccess(facts: AccessFacts, linked: boolean): { state: string; reason: string } {
  return {
    state: APP_ACCESS_LABELS[resolveAccessTier({ ...facts, accessOverride: null })],
    reason: arboxReason(facts, linked),
  };
}

/** The app itself: everything, or the digital course alone (`resolveAccessTier()`, the middleware's rule). */
export function appAccessStatus(
  facts: AccessFacts,
  arbox: { userId: number | null; syncedOn: string | null },
  today: string,
): AccessStatus {
  const reason = arboxReason(facts, arbox.userId !== null);
  const synced =
    arbox.syncedOn === null
      ? "עוד לא עודכן מ-Arbox"
      : `עודכן ${arbox.syncedOn === today ? "היום" : `ב-${shortDateIn(arbox.syncedOn, today)}`}`;
  return {
    state: APP_ACCESS_LABELS[resolveAccessTier(facts)],
    manual: facts.accessOverride !== null,
    why: arbox.userId === null ? `${reason}.` : `${reason}. לפי Arbox (מזהה ${arbox.userId}), ${synced}.`,
  };
}

const NOT_TRAINING = "אין מנוי, כרטיסייה או מסלול פעילים";

/**
 * The courses, by canOpenCourse()'s rule: who is limited to the digital course,
 * the admin's date, then whether he trains now. While the rule is not on yet
 * (no good sweep a week old) every active account opens them, and a date set
 * ahead of it waits.
 */
export function courseAccessStatus(viewer: CourseViewer, ctx: CourseAccessContext): AccessStatus {
  const { today, lastGoodSweepOn } = ctx;
  const show = (day: string) => shortDateIn(day, today);
  const until = viewer.accessUntil !== null && viewer.accessUntil >= today ? viewer.accessUntil : null;

  if (viewer.courseOnly) {
    const idle = until ? ` התאריך שנקבע, ${show(until)}, לא פותח קורסים אחרים כל עוד זה כך.` : "";
    return { state: "רק הקורס הדיגיטלי", manual: false, why: `זה מה שפתוח לו באפליקציה.${idle}` };
  }
  if (lastGoodSweepOn === null) {
    const waiting = until ? ` התאריך שנקבע, ${show(until)}, יתחיל לקבוע אז.` : "";
    return viewer.isActive
      ? { state: "פתוחים", manual: false, why: `בינתיים הם פתוחים לכל חשבון פעיל, עד שתתחיל הבדיקה מי מתאמן.${waiting}` }
      : { state: "סגורים למי שלא פעיל", manual: false, why: `החשבון כבוי, ופתוחים רק קורסים שמיועדים לכולם.${waiting}` };
  }

  const seen = viewer.seenTrainingOn;
  const seenNow = seen !== null && isTrainingNow({ seenTrainingOn: seen, accessUntil: null }, ctx);
  if (until) {
    const why = seenNow ? "גם בלי התאריך הם פתוחים, כי הוא מתאמן עכשיו." : "לא מתאמן עכשיו, הושאר לו עד התאריך הזה.";
    return { state: `פתוחים עד ${show(until)}`, manual: true, why };
  }
  if (seenNow) {
    return { state: "פתוחים", manual: false, why: `מתאמן עכשיו: מנוי, כרטיסייה או מסלול פעילים ב-${show(seen)}.` };
  }
  return viewer.boughtCourse
    ? { state: "רק הקורס הדיגיטלי", manual: false, why: `קנה אותו. ${NOT_TRAINING}.` }
    : { state: "סגורים", manual: false, why: `${NOT_TRAINING}.` };
}
