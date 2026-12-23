import { Info } from "lucide-react";
import { AttentionNote } from "@/components/admin/lists/AttentionNote";
import { formatIsoDay } from "@/lib/utils/date";
import type { CourseSweepNotice as Notice } from "@/lib/course-access/status";

function noticeText(notice: Exclude<Notice, { kind: "ok" }>): string {
  switch (notice.kind) {
    case "unread":
      return "לא הצלחנו לקרוא את מצב הבדיקה הלילית של הגישה לקורסים.";
    case "never":
      return "הבדיקה הלילית של הגישה לקורסים עוד לא הצליחה. עד אז הגישה לפי הכלל הקודם.";
    case "pending":
      return `הגישה לקורסים לפי אימון פעיל תופעל ב-${formatIsoDay(notice.ruleOnFrom)}. עד אז אפשר לסמן מתאמנים פעילים בכרטיס שלהם.`;
    case "stale":
      return `הבדיקה הלילית של הגישה לקורסים לא הצליחה מאז ${formatIsoDay(notice.lastGood)}. הגישה נקבעת לפי הבדיקה הזו, כדאי לבדוק את הסנכרון עם Arbox.`;
  }
}

/**
 * The admins' line about the nightly course-access sweep (courseSweepNotice):
 * nothing while it is healthy, a warning when it stopped succeeding.
 */
export function CourseSweepNotice({ notice }: { notice: Notice }) {
  if (notice.kind === "ok") return null;
  const warn = notice.kind === "stale" || notice.kind === "unread";
  if (warn) return <AttentionNote role="alert">{noticeText(notice)}</AttentionNote>;
  return (
    <p role="status" className="flex items-start gap-2.5 rounded-xl border border-forest/10 bg-card px-3.5 py-3 text-sm text-muted-foreground">
      <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      {noticeText(notice)}
    </p>
  );
}
