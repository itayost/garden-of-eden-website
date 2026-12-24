import { hebrewWeekday } from "@/lib/utils/date";
import { addDays, daysBetween, shortDateIn } from "@/lib/utils/iso-date";
import { OPEN_LEAD_STATUSES, type Lead, type LeadStatus } from "@/types/leads";

/**
 * "Call this lead back" (תזכורת לחזור לליד): the day staff promised, an hour
 * if one was named, and what to remember. Pure.
 *
 * A lead has at most one open reminder, on its own row. It shows on the
 * dashboard of the Lead owner; a lead with no owner, or whose owner's account
 * is shut out, shows it to whoever set it (features/staff-tasks).
 */

export interface CallbackInput {
  /** The Israel day, YYYY-MM-DD. */
  readonly on: string;
  /** "13:00", or null when only a day was named. */
  readonly time: string | null;
  readonly note: string | null;
}

export type CallbackFields = Pick<
  Lead,
  "callback_on" | "callback_time" | "callback_note" | "callback_set_by" | "callback_set_at"
>;

export const CALLBACK_NOTE_MAX = 200;

/** Further ahead than this is a slip in the date, not a promise. */
export const CALLBACK_MAX_DAYS = 365;

/** Only a lead still being worked on has a reminder. */
export const canHaveCallback = (status: LeadStatus): boolean =>
  (OPEN_LEAD_STATUSES as readonly LeadStatus[]).includes(status);

/** The columns of a closed reminder. */
export const NO_CALLBACK: CallbackFields = {
  callback_on: null,
  callback_time: null,
  callback_note: null,
  callback_set_by: null,
  callback_set_at: null,
};

/** The reminder open on the lead, or null. The database answers a time with seconds. */
export function callbackOf(
  lead: Pick<Lead, "callback_on" | "callback_time" | "callback_note">,
): CallbackInput | null {
  if (!lead.callback_on) return null;
  return { on: lead.callback_on, time: lead.callback_time?.slice(0, 5) ?? null, note: lead.callback_note };
}

export function callbackColumns(input: CallbackInput, setBy: string, now: Date): CallbackFields {
  // By code point, so a cut never splits an emoji.
  const note = [...(input.note?.trim() ?? "")].slice(0, CALLBACK_NOTE_MAX).join("").trim();
  return {
    callback_on: input.on,
    callback_time: input.time,
    callback_note: note || null,
    callback_set_by: setBy,
    callback_set_at: now.toISOString(),
  };
}

/** Why the day cannot be promised, or null. */
export function callbackProblem(on: string, today: string): string | null {
  const ahead = daysBetween(today, on);
  if (ahead < 0) return "היום שנבחר לתזכורת כבר עבר";
  if (ahead > CALLBACK_MAX_DAYS) return "אפשר לקבוע תזכורת עד שנה קדימה";
  return null;
}

/** The three nearest days as one tap each, Saturday left out: היום, מחר, יום ראשון. */
export function callbackDays(today: string): readonly { readonly date: string; readonly label: string }[] {
  return [0, 1, 2, 3]
    .map((ahead) => addDays(today, ahead))
    .filter((date) => hebrewWeekday(date) !== "שבת")
    .slice(0, 3)
    .map((date) => ({ date, label: nearDay(date, today) ?? hebrewWeekday(date) }));
}

/** The day a new reminder starts on: the first one after today. */
export const defaultCallbackDay = (today: string): string =>
  callbackDays(today).find((day) => day.date > today)!.date;

/** "היום", "מחר" or "אתמול"; null for any other day. */
export function nearDay(date: string, today: string): string | null {
  const ahead = daysBetween(today, date);
  return ahead === 0 ? "היום" : ahead === 1 ? "מחר" : ahead === -1 ? "אתמול" : null;
}

/** What follows "לחזור": "מחר, יום שישי 25.12, ב-13:00", or "ביום שני 28.12". */
export function callbackWhen(callback: Pick<CallbackInput, "on" | "time">, today: string): string {
  const day = `${hebrewWeekday(callback.on)} ${shortDateIn(callback.on, today)}`;
  const near = nearDay(callback.on, today);
  return [near, near ? day : `ב${day}`, callback.time && `ב-${callback.time}`].filter(Boolean).join(", ");
}

/** Past its day, or past its hour today. `clock` is the Israel time now, "13:05". */
export function isLateCallback(callback: Pick<CallbackInput, "on" | "time">, today: string, clock: string): boolean {
  if (callback.on !== today) return callback.on < today;
  return callback.time !== null && callback.time < clock;
}
