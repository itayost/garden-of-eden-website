import type { NoteCategoryType, TraineeNote, TraineeReportNotes } from "@/lib/utils/trainee-notes";

/** Each kind of note, named as the Shift report form names it. */
export const NOTE_LABELS: Record<NoteCategoryType, string> = {
  worked_on: "על מה עבדו",
  injuries: "פציעה או כאב",
  limitations: "מגבלה",
  discipline: "משמעת",
  mental_state: "מצב רוח",
  achievements: "שיפור בולט",
  praise: "פרגון",
  video_feedback: "וידאו להורה",
  new_trainee: "מתאמן חדש",
};

/** What a coach must know before the next training; the only notes in colour. */
export const MARKED_NOTES: ReadonlySet<NoteCategoryType> = new Set(["injuries", "limitations"]);

/** A note's topics, then what the coach wrote; empty for a mark alone. */
export function noteText(note: TraineeNote): string {
  return [note.achievementCategories?.join(", "), note.details?.trim()].filter(Boolean).join(" · ");
}

/** The reports where only these notes are left, without the ones left empty. */
function keepNotes(reports: readonly TraineeReportNotes[], keep: (note: TraineeNote) => boolean): TraineeReportNotes[] {
  return reports
    .map((report) => ({ ...report, notes: report.notes.filter(keep) }))
    .filter((report) => report.notes.length > 0);
}

/**
 * The reports that say something about the trainee. The Shift report files
 * every picked trainee under "worked on", so one with no topic and no text
 * only says they were there.
 */
export function writtenNotes(reports: readonly TraineeReportNotes[]): TraineeReportNotes[] {
  return keepNotes(reports, (note) => note.type !== "worked_on" || noteText(note) !== "");
}

const FILTERS = [
  { key: "all", label: "הכל", types: null },
  { key: "attention", label: "לשים לב", types: ["injuries", "limitations", "discipline", "mental_state"] },
  { key: "work", label: "עבודה", types: ["worked_on"] },
  { key: "praise", label: "מחמאות", types: ["achievements", "praise"] },
] as const satisfies readonly { key: string; label: string; types: readonly NoteCategoryType[] | null }[];

export type NoteFilterKey = (typeof FILTERS)[number]["key"];

/** The reports with only the notes a filter is about. */
export function filterNotes(reports: readonly TraineeReportNotes[], key: NoteFilterKey): TraineeReportNotes[] {
  const types: readonly NoteCategoryType[] | null = FILTERS.find((f) => f.key === key)?.types ?? null;
  return keepNotes(reports, (note) => types === null || types.includes(note.type));
}

/** The filters worth showing, each with how many reports it shows; none when they would change nothing. */
export function noteFilters(reports: readonly TraineeReportNotes[]): { key: NoteFilterKey; label: string; count: number }[] {
  const filters = FILTERS.map(({ key, label }) => ({ key, label, count: filterNotes(reports, key).length }));
  const kinds = new Set(reports.flatMap((report) => report.notes.map((note) => note.type)));
  return kinds.size > 1 ? filters.filter((filter) => filter.count > 0) : [];
}
