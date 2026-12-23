/**
 * Display helpers for the results page: names and times as the grid shows
 * them, paging, the dates under the title and the one-line summaries. Pure,
 * so the server page and the client components import the same functions.
 */
import { daysBetween, shortDate } from "@/lib/utils/iso-date";
import { israelClock, israelDateStr } from "@/lib/utils/israel-time";
import { progressPercent } from "@/lib/utils/math";
import { joinDot } from "./format";
import type { GridRow, QuestionSummary, ReportIdentity, SurveyReport } from "./report";
import { SURVEY_PAGE_SIZE, type SurveyQuestion, type SurveyRecord, type SurveyState } from "./types";

const MAX_RATING = 5;

/** The name to show: a Response keeps no name of its own, so a profile that is gone reads as nameless. */
export function displayName(fullName: string): string {
  return fullName.trim() === "" ? "חניך ללא שם" : fullName;
}

/** "17:42": the moment as a clock in Israel time. */
export { israelClock };

/** "28.10": the Israel day of a moment, day then month, neither padded. */
export function israelDayMonth(iso: string): string {
  return shortDate(israelDateStr(iso));
}

/** "28.10 · 17:42": the sent column and the Response sheet. */
export function sentAtText(iso: string): string {
  return `${israelDayMonth(iso)} · ${israelClock(iso)}`;
}

/** The three segments' counts, from the report's totals (never from list lengths). */
export function segmentCounts(totals: SurveyReport["totals"]): {
  answered: number;
  seen: number;
  unseen: number;
} {
  return {
    answered: totals.answered,
    seen: totals.seen - totals.answered,
    unseen: totals.audience - totals.seen,
  };
}

/** The last page of `total` rows; an empty list still has page 1. */
export function lastPage(total: number): number {
  return Math.max(1, Math.ceil(total / SURVEY_PAGE_SIZE));
}

/** A 1-based page held inside 1 to the last page. */
export function clampPage(page: number, total: number): number {
  return Math.min(Math.max(1, page), lastPage(total));
}

/** The rows of one 1-based page, clamped to the last page. */
export function pageSlice<T>(items: readonly T[], page: number): T[] {
  const start = (clampPage(page, items.length) - 1) * SURVEY_PAGE_SIZE;
  return items.slice(start, start + SURVEY_PAGE_SIZE);
}

/** A share of the whole, 0 to 100 and unrounded (a bar's width); 0 for an empty whole. */
export function percentOf(part: number, whole: number): number {
  return whole === 0 ? 0 : (part / whole) * 100;
}

export function daysLeftText(days: number): string {
  if (days <= 0) return "נסגר היום";
  if (days === 1) return "נשאר יום אחד";
  return `נשארו ${days} ימים`;
}

type RunDates = Pick<SurveyRecord, "opensOn" | "closesOn" | "closedAt">;

/**
 * The line under the title: "22.10 עד 5.11 · נשארו 7 ימים". The end is the
 * day it was closed early, else its close date; the days left only while open.
 */
export function runDatesText(dates: RunDates, state: SurveyState, today: string): string {
  const { opensOn, closesOn, closedAt } = dates;
  const end = closedAt !== null ? israelDayMonth(closedAt) : closesOn !== null ? shortDate(closesOn) : null;
  if (end === null) return `${state === "scheduled" ? "ייפתח" : "נפתח"} ${shortDate(opensOn)}`;
  const range = `${shortDate(opensOn)} עד ${end}`;
  // Whole days from today to the close day, both Israel days; 0 on the close day itself.
  const showDaysLeft = state === "open" && closesOn !== null;
  return showDaysLeft ? `${range} · ${daysLeftText(daysBetween(today, closesOn))}` : range;
}

/** "חיפה · 2014": a Trainee's branches and birth year, a missing part left out. */
export function branchYearText(branchNames: readonly string[], birthYear: number | null): string {
  return joinDot([branchNames.join(", "), birthYear === null ? "" : String(birthYear)]);
}

/** The birth years the filter offers, newest first, with the chosen one kept even when nobody has it. */
export function yearOptions(birthYears: readonly number[], selected: number | null): number[] {
  const years = new Set(selected === null ? birthYears : [...birthYears, selected]);
  return [...years].sort((a, b) => b - a);
}

/** One line of a Question's distribution: an answer, how many gave it and their share of those who answered. */
export interface DistributionRow {
  key: string;
  label: string;
  count: number;
  pct: number;
}

/** "5, מאוד" at the ends of the scale that have a label, the number alone elsewhere. */
function ratingLabel(rating: number, question: Pick<SurveyQuestion, "lowLabel" | "highLabel">): string {
  const end = rating === MAX_RATING ? question.highLabel : rating === 1 ? question.lowLabel : null;
  return end === null || end.trim() === "" ? String(rating) : `${rating}, ${end}`;
}

/** How the answers of a Question split: ratings from 5 down, options in the order they were asked, none for free text. */
export function distributionRows(question: SurveyQuestion, summary: QuestionSummary): DistributionRow[] {
  if (summary.kind === "text") return [];
  if (summary.kind === "rating") {
    return summary.counts
      .map((count, index) => ({
        key: String(index + 1),
        label: ratingLabel(index + 1, question),
        count,
        pct: progressPercent(count, summary.answered),
      }))
      .reverse();
  }
  return summary.options.map(({ optionId, label, count, pct }) => ({ key: optionId, label, count, pct }));
}

/** Everyone who gave one answer. */
export interface AnswerGroup {
  key: string;
  label: string;
  people: ReportIdentity[];
}

/**
 * Who answered what: the lines of the distribution somebody chose, each with
 * its Trainees by name. Free text has no groups, each answer carries its writer.
 */
export function answerGroups(
  question: SurveyQuestion,
  summary: QuestionSummary,
  rows: readonly GridRow[],
): AnswerGroup[] {
  const optionLabel = new Map(question.options.map((option) => [option.id, option.label]));
  const gave = (row: GridRow, key: string): boolean => {
    const answer = row.answers[question.id];
    if (answer === undefined) return false;
    if (answer.rating !== null) return String(answer.rating) === key;
    return answer.optionLabels.includes(optionLabel.get(key) ?? "");
  };
  return distributionRows(question, summary)
    .filter((line) => line.count > 0)
    .map(({ key, label }) => ({
      key,
      label,
      people: rows
        .filter((row) => gave(row, key))
        .map(({ profileId, fullName, branchNames, birthYear }) => ({ profileId, fullName, branchNames, birthYear }))
        .sort((a, b) => a.fullName.localeCompare(b.fullName, "he")),
    }));
}

/** A rating average to one decimal ("4.0"), or a dash when nobody rated. */
export function averageText(average: number | null): string {
  return average === null ? "–" : average.toFixed(1);
}

/** "ענו 41 · ממוצע 4.1": what a Question got, in a few words. */
export function answeredLine(summary: QuestionSummary): string {
  const average = summary.kind === "rating" && summary.average !== null ? `ממוצע ${averageText(summary.average)}` : "";
  return joinDot([`ענו ${summary.answered}`, average]);
}

/** "מתוך 58 שראו. עוד 34 לא ראו את הסקר": the rest of the sentence after how many answered. */
export function reachSentence(totals: SurveyReport["totals"]): string {
  const { unseen } = segmentCounts(totals);
  const seen = `מתוך ${totals.seen} שראו`;
  if (unseen === 0) return `${seen}. כולם ראו את הסקר`;
  return unseen === 1 ? `${seen}. עוד אחד לא ראה את הסקר` : `${seen}. עוד ${unseen} לא ראו את הסקר`;
}

/** The delete confirmation's body: how many Responses go with the Survey. */
export function deleteDescription(responseCount: number): string {
  if (responseCount === 0) return "הסקר והשאלות שלו יימחקו, ואי אפשר לשחזר אותם.";
  const responses =
    responseCount === 1 ? "והתשובה היחידה שנשלחה אליו" : `ו-${responseCount} התשובות שנשלחו אליו`;
  return `הסקר, השאלות שלו ${responses} יימחקו, ואי אפשר לשחזר אותם.`;
}
