/**
 * How a stored message reads on the staff screen. Pure.
 */
import { israelClock, israelDateStr } from "@/lib/utils/israel-time";
import { addDays, shortDate, shortDateIn } from "@/lib/utils/iso-date";

const KIND_LABELS: Record<string, string> = {
  image: "תמונה",
  video: "סרטון",
  audio: "הודעה קולית",
  document: "קובץ",
  sticker: "מדבקה",
  location: "מיקום",
  contacts: "איש קשר",
  flow_reply: "תשובה לטופס",
  template: "הודעת תבנית",
};

/** The words of a message, or what it was when it has none ("[הודעה קולית]"). */
export function messageText(kind: string, body: string | null): string {
  const label = KIND_LABELS[kind];
  if (body && label && kind !== "template") return `[${label}] ${body}`;
  if (body) return body;
  return `[${label ?? "הודעה שאינה טקסט"}]`;
}

/** "14:05" today, else "3.12 14:05", in Israel time. */
export function messageTime(sentAt: string, now: Date): string {
  const day = israelDateStr(sentAt);
  const clock = israelClock(sentAt);
  return day === israelDateStr(now) ? clock : `${shortDate(day)} ${clock}`;
}

/** The heading over a day of a conversation: "היום", "אתמול", else its date. */
export function dayLabel(sentAt: string, now: Date): string {
  const day = israelDateStr(sentAt);
  const today = israelDateStr(now);
  if (day === today) return "היום";
  return day === addDays(today, -1) ? "אתמול" : shortDateIn(day, today);
}

/** Who wrote an outgoing message; a customer's needs no name. */
export const AUTHOR_LABELS = { customer: null, bot: "הבוט", staff: "צוות", system: "אוטומטי" } as const;
