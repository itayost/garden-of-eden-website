/**
 * The template staff send once the 24-hour window is closed, so the customer
 * can answer and the conversation goes on. Its text must match the template
 * Meta approved (WHATSAPP_STAFF_REPLY_TEMPLATE_NAME, Utility, body {{1}}).
 * Pure.
 */
import { firstWord } from "@/lib/utils/profile";

export const STAFF_REPLY_TEMPLATE_TEXT =
  "שלום {{1}}, כאן הצוות של גארדן אוף עדן. חזרנו אליך לגבי הפנייה שלך. אפשר להשיב להודעה הזו ונמשיך מכאן.";

/** {{1}}: the first name on the WhatsApp profile, else "רב" ("שלום רב"). */
export function staffReplyGreeting(contactName: string | null): string {
  return firstWord(contactName) || "רב";
}

export function staffReplyText(greeting: string): string {
  return STAFF_REPLY_TEMPLATE_TEXT.replace("{{1}}", greeting);
}
