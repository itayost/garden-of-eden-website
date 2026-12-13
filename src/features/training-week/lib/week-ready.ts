import { trainingWeekDates } from "@/lib/schedule/training-week";
import { shortDate } from "@/lib/utils/iso-date";

/**
 * The "השבוע מוכן" message (online track, stage 3), pure: which week the
 * coach finished and where the link opens. A coach builds next week from
 * Thursday (the online_week_unbuilt task), so the words name that week and
 * the link opens its Sunday; this week's link opens today. The template
 * WHATSAPP_WEEK_READY_TEMPLATE_NAME carries {{1}} the first name, {{2}} the
 * week words and a URL button ending in `?date={{1}}`; weekReadyText() is
 * the same words for sending by hand while the template is unset.
 */
export const WORKOUT_URL = `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.edengarden.co.il"}/dashboard/workout`;

export interface WeekReadyMessage {
  /** "לשבוע הזה", or "לשבוע שמתחיל ב-20.12". */
  weekWords: string;
  /** The day the link opens: today in this week, else the week's Sunday. */
  openDate: string;
}

export function weekReadyMessage(day: string, today: string): WeekReadyMessage {
  const sunday = trainingWeekDates(day)[0];
  return sunday === trainingWeekDates(today)[0]
    ? { weekWords: "לשבוע הזה", openDate: today }
    : { weekWords: `לשבוע שמתחיל ב-${shortDate(sunday)}`, openDate: sunday };
}

export function weekReadyText(firstName: string, message: WeekReadyMessage): string {
  return `היי ${firstName}, האימונים שלך ${message.weekWords} מוכנים באפליקציה: ${WORKOUT_URL}?date=${message.openDate}`;
}
