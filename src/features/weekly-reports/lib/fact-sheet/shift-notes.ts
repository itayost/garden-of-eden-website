/**
 * Shift report entries about one Trainee, as Fact sheet items and Holds. Pure.
 *
 * A category's shared details text may name other children, so it is copied
 * only when the category names this Trainee alone. Sensitive categories copy
 * nothing at all; they only hold the report. A written category whose text
 * speaks of pain or an injury is treated the same: the text stays out and the
 * report is held. The player's name in a text becomes `{שם}`. extractTraineeNotes() is not used
 * here because it falls back to the shared text whatever the category names.
 */

import {
  CATEGORY_COLUMNS,
  NOTE_CATEGORY_LABELS,
  parsePerTrainee,
  type NoteCategoryType,
  type PerTraineeEntries,
  type ShiftReportForNotes,
} from "@/lib/utils/trainee-notes";
import { addDays } from "@/lib/utils/iso-date";
import { ACHIEVEMENT_CATEGORIES, WORK_TOPICS } from "@/lib/validations/shift-report";
import { isMedicalText } from "../forbidden-words";
import { byDate, firstWord, holdDate, textOrNull } from "./format";
import { reportWeekEnd } from "../report-week";
import { monthOf } from "./history";
import { maskName } from "./mask-name";
import { noteHandling } from "./sensitive";
import type { EarlierNote, HoldReason, ProgressFact, TraineeWeekInput, WorkedOnFact } from "./types";

export type CategoryColumn = (typeof CATEGORY_COLUMNS)[number];

const PROGRESS_TYPES: readonly NoteCategoryType[] = ["achievements", "video_feedback", "praise"];

function idsOf(report: ShiftReportForNotes, column: CategoryColumn): string[] {
  const ids: unknown = report[column.traineeIdsKey];
  return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === "string") : [];
}

function entriesOf(report: ShiftReportForNotes, column: CategoryColumn): PerTraineeEntries {
  return parsePerTrainee(report[column.perTraineeKey]) ?? {};
}

/**
 * Every Trainee the category names, by its id list or its per-trainee keys.
 * The raw keys count, even one whose entry is malformed: it still names a child.
 */
function namedIds(report: ShiftReportForNotes, column: CategoryColumn): Set<string> {
  const perTrainee: unknown = report[column.perTraineeKey];
  const keys = typeof perTrainee === "object" && perTrainee !== null && !Array.isArray(perTrainee)
    ? Object.keys(perTrainee)
    : [];
  return new Set([...idsOf(report, column), ...keys]);
}

function ownEntry(report: ShiftReportForNotes, column: CategoryColumn, traineeId: string) {
  const entries = entriesOf(report, column);
  return Object.hasOwn(entries, traineeId) ? entries[traineeId] : undefined;
}

/**
 * The Trainee's own per-trainee details when not blank; else the report-level
 * details only when the category names this Trainee alone; else null.
 */
export function traineeDetails(
  report: ShiftReportForNotes,
  column: CategoryColumn,
  traineeId: string,
): string | null {
  const own = textOrNull(ownEntry(report, column, traineeId)?.details);
  if (own !== null) return own;
  const named = namedIds(report, column);
  if (named.size !== 1 || !named.has(traineeId)) return null;
  const shared: unknown = report[column.detailsKey];
  return typeof shared === "string" ? textOrNull(shared) : null;
}

/** The entry's categories, kept only when they are known topics. */
function categoriesOf(report: ShiftReportForNotes, column: CategoryColumn, traineeId: string): string[] {
  const known: readonly string[] =
    column.type === "worked_on" ? WORK_TOPICS : column.type === "achievements" ? ACHIEVEMENT_CATEGORIES : [];
  const raw = ownEntry(report, column, traineeId)?.categories ?? [];
  return raw.filter((category) => known.includes(category));
}

function sourceOf(report: ShiftReportForNotes): string {
  const trainer = firstWord(report.trainer_name);
  return trainer ? `דוח משמרת, המאמן ${trainer}` : "דוח משמרת";
}

interface Mention {
  report: ShiftReportForNotes;
  column: CategoryColumn;
}

function mentionsOf(reports: readonly ShiftReportForNotes[], traineeId: string): Mention[] {
  const sorted = [...reports].sort((a, b) => a.report_date.localeCompare(b.report_date));
  return sorted.flatMap((report) =>
    CATEGORY_COLUMNS.filter((column) => namedIds(report, column).has(traineeId)).map((column) => ({
      report,
      column,
    })),
  );
}

/** The details as the model may read them: none when medical, and never with the player's name. */
function safeDetails(m: Mention, traineeId: string, fullName: string | null): string | null {
  const details = traineeDetails(m.report, m.column, traineeId);
  return details === null || isMedicalText(details) ? null : maskName(details, fullName);
}

function workedOnOf(m: Mention, traineeId: string, fullName: string | null): WorkedOnFact[] {
  const details = safeDetails(m, traineeId, fullName);
  const items = [...categoriesOf(m.report, m.column, traineeId), ...(details ? [details] : [])];
  return items.length === 0 ? [] : [{ date: m.report.report_date, source: sourceOf(m.report), items }];
}

function progressOf(m: Mention, traineeId: string, fullName: string | null): ProgressFact {
  return {
    date: m.report.report_date,
    source: sourceOf(m.report),
    label: NOTE_CATEGORY_LABELS[m.column.type],
    details: safeDetails(m, traineeId, fullName),
    categories: categoriesOf(m.report, m.column, traineeId),
  };
}

function holdOf(m: Mention): HoldReason {
  const label = NOTE_CATEGORY_LABELS[m.column.type];
  return { code: "sensitive", text: `דוח משמרת מ-${holdDate(m.report.report_date)} מציין ${label}` };
}

/** A medical text under a written category: held for a person, like the sensitive categories. */
function medicalHolds(written: readonly Mention[], traineeId: string): HoldReason[] {
  return written.flatMap((m): HoldReason[] => {
    const details = traineeDetails(m.report, m.column, traineeId);
    return details !== null && isMedicalText(details)
      ? [{ code: "sensitive", text: `דוח משמרת מ-${holdDate(m.report.report_date)} מזכיר כאב או פציעה` }]
      : [];
  });
}

const MAX_EARLIER_NOTES = 3;
/** Notes older than this before the week are named by their month. */
const RECENT_NOTE_DAYS = 21;

/**
 * What coaches wrote about the Trainee before this week, newest first. A
 * report that also names them in a sensitive category gives nothing. A note the
 * last sent report could already use is marked `told`, so a family does not
 * read the same praise two weeks in a row.
 */
export function earlierNotes(
  reports: readonly ShiftReportForNotes[],
  { traineeId, fullName, weekStart, lastSentWeek }: Pick<TraineeWeekInput, "traineeId" | "fullName" | "weekStart" | "lastSentWeek">,
): EarlierNote[] {
  const toldUntil = lastSentWeek === null ? null : reportWeekEnd(lastSentWeek);
  const recentFrom = addDays(weekStart, -RECENT_NOTE_DAYS);
  const mentions = mentionsOf(reports, traineeId);
  const sensitive = new Set(
    mentions.filter((m) => noteHandling(m.column.type) === "sensitive").map((m) => m.report.id),
  );
  return mentions
    .filter((m) => noteHandling(m.column.type) === "written" && !sensitive.has(m.report.id))
    .flatMap((m) => {
      const text = safeDetails(m, traineeId, fullName);
      const date = m.report.report_date;
      const when = date >= recentFrom ? "בשבועות האחרונים" : `ב${monthOf(date, reportWeekEnd(weekStart))}`;
      const told = toldUntil !== null && date <= toldUntil;
      return text === null ? [] : [{ date, source: sourceOf(m.report), text, when, told }];
    })
    .reverse()
    .slice(0, MAX_EARLIER_NOTES);
}

export function shiftReportFacts(
  reports: readonly ShiftReportForNotes[],
  traineeId: string,
  fullName: string | null = null,
): { workedOn: WorkedOnFact[]; progress: ProgressFact[]; holds: HoldReason[] } {
  const mentions = mentionsOf(reports, traineeId);
  const written = mentions.filter((m) => noteHandling(m.column.type) === "written");
  return {
    workedOn: byDate(written.filter((m) => m.column.type === "worked_on").flatMap((m) => workedOnOf(m, traineeId, fullName))),
    progress: byDate(
      written.filter((m) => PROGRESS_TYPES.includes(m.column.type)).map((m) => progressOf(m, traineeId, fullName)),
    ),
    holds: [
      ...mentions.filter((m) => noteHandling(m.column.type) === "sensitive").map(holdOf),
      ...medicalHolds(written, traineeId),
    ],
  };
}
