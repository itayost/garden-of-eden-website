/**
 * Reads the results page's URL parameters into ReportFilters. Pure: anything
 * the viewer could not have chosen from the page falls back to its default.
 */
import type { ReportFilters, ReportSegment } from "./report";

type SearchParams = Record<string, string | string[] | undefined>;

/** The three views of the results page, in the order the segmented control shows them. */
export const REPORT_SEGMENTS: readonly ReportSegment[] = ["answered", "seen", "unseen"];

/** The two ways to read the results: a block per Question, or a row per Trainee. */
export type ResultsView = "questions" | "people";
const DEFAULT_SEGMENT: ReportSegment = "answered";
const MIN_BIRTH_YEAR = 1990;
const MAX_BIRTH_YEAR = 2030;
/** The name search is cut to this many characters (the page keeps the same limit on its input). */
const MAX_SEARCH_LENGTH = 60;
/** Nine digits keeps the number a safe integer. */
const WHOLE_NUMBER = /^\d{1,9}$/;

/** A repeated parameter (?year=2014&year=2015) counts as its first value. */
function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function wholeNumber(value: string | undefined): number | null {
  return value !== undefined && WHOLE_NUMBER.test(value) ? Number(value) : null;
}

function parseBirthYear(value: string | undefined): number | null {
  const year = wholeNumber(value);
  return year !== null && year >= MIN_BIRTH_YEAR && year <= MAX_BIRTH_YEAR ? year : null;
}

function parsePage(value: string | undefined): number {
  const page = wholeNumber(value);
  return page !== null && page >= 1 ? page : 1;
}

/** Trimmed and cut to 60 characters (whole characters, not halves of a pair). */
function parseSearch(value: string | undefined): string {
  const characters = Array.from((value ?? "").trim());
  return characters.slice(0, MAX_SEARCH_LENGTH).join("").trim();
}

/**
 * `allowedBranchIds` are the branches the viewer may filter by; a branch
 * outside them is dropped rather than trusted.
 */
export function parseReportFilters(
  params: SearchParams,
  allowedBranchIds: readonly string[],
): ReportFilters {
  const branch = firstValue(params.branch);
  const segment = firstValue(params.segment);
  return {
    branchId: branch !== undefined && allowedBranchIds.includes(branch) ? branch : null,
    birthYear: parseBirthYear(firstValue(params.year)),
    segment: REPORT_SEGMENTS.find((s) => s === segment) ?? DEFAULT_SEGMENT,
    search: parseSearch(firstValue(params.q)),
    page: parsePage(firstValue(params.page)),
  };
}

/**
 * Whether a branch or birth-year filter cuts the report down. The name search
 * and the page do not: they never change who the report counts.
 */
export function isNarrowed(filters: ReportFilters): boolean {
  return filters.branchId !== null || filters.birthYear !== null;
}

/** The tab the address opens. A segment belongs to the Trainees' tab, so an older link that names one opens it. */
export function parseResultsView(params: SearchParams): ResultsView {
  return firstValue(params.view) === "people" || firstValue(params.segment) !== undefined ? "people" : "questions";
}

/**
 * The address of one of the two tabs. The branch and the birth year go along,
 * since both tabs are narrowed by them; the name search and the page stay behind.
 */
export function resultsHref(
  surveyId: string,
  view: ResultsView,
  filters: Pick<ReportFilters, "branchId" | "birthYear">,
  segment: ReportSegment = DEFAULT_SEGMENT,
): string {
  const params = new URLSearchParams();
  if (view === "people") params.set("view", "people");
  if (view === "people" && segment !== DEFAULT_SEGMENT) params.set("segment", segment);
  if (filters.branchId !== null) params.set("branch", filters.branchId);
  if (filters.birthYear !== null) params.set("year", String(filters.birthYear));
  const query = params.toString();
  return `/admin/surveys/${surveyId}${query === "" ? "" : `?${query}`}`;
}
