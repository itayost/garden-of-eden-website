import { shortDate } from "@/lib/utils/iso-date";
import { STAFF_ENDING_DAYS, type EndingEntry, type EndingInput, type ExpiredEntry } from "./ending-soon";

/** How a row says when a plan ends. Pure. */
export interface EndingWhen {
  /** "24.12", for a plan that ends or ended by date. */
  readonly day: string | null;
  /** "2 אימונים", for a card running out. */
  readonly main: string | null;
  /** The small line under it. */
  readonly note: string;
  /** To call today: the row's one red. */
  readonly urgent: boolean;
}

const daysText = (n: number) => (n === 1 ? "יום אחד" : `${n} ימים`);
const sessionsText = (left: number) => (left === 0 ? "0 נותרו" : left === 1 ? "אימון אחד" : `${left} אימונים`);
const bookedText = (booked: number) => (booked === 1 ? "אחד שמור" : `${booked} שמורים`);

/** Days left from here on are marked. */
const URGENT_DAYS = 3;

function expiredNote(daysAgo: number): string {
  if (daysAgo === 0) return "הסתיים היום";
  return daysAgo === 1 ? "לפני יום" : `לפני ${daysAgo} ימים`;
}

export function endingWhen(row: EndingEntry<EndingInput> | ExpiredEntry<EndingInput>): EndingWhen {
  const day = shortDate(row.endsOn);
  if ("daysAgo" in row) return { day, main: null, note: expiredNote(row.daysAgo), urgent: true };
  if (row.by === "date") {
    return {
      day,
      main: null,
      note: row.daysLeft === 0 ? "מסתיים היום" : daysText(row.daysLeft),
      urgent: row.daysLeft <= URGENT_DAYS,
    };
  }

  const left = row.sessionsLeft ?? 0;
  const note = [
    row.booked > 0 && bookedText(row.booked),
    row.daysLeft <= STAFF_ENDING_DAYS && (row.daysLeft === 0 ? "היום" : daysText(row.daysLeft)),
    `עד ${day}`,
  ];
  return { day: null, main: sessionsText(left), note: note.filter(Boolean).join(" · "), urgent: left <= 1 };
}
