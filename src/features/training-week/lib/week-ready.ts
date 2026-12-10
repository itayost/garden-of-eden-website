/**
 * The "השבוע מוכן" message (online track, stage 3): the words the template
 * says, for sending by hand while WHATSAPP_WEEK_READY_TEMPLATE_NAME is unset.
 * Pure.
 */
export const WORKOUT_URL = `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.edengarden.co.il"}/dashboard/workout`;

export function weekReadyText(firstName: string): string {
  return `היי ${firstName}, האימונים שלך לשבוע הזה מוכנים באפליקציה: ${WORKOUT_URL}`;
}
