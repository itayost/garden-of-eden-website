/**
 * What a Surveys list row says about time, and the counts on the list's
 * filters. Pure; days are Israel calendar dates in YYYY-MM-DD form.
 */
import { daysBetween, shortDate } from "@/lib/utils/iso-date";
import { SURVEY_LIST_FILTERS, matchesListFilter, type SurveyListFilter } from "./state";
import type { SurveyState } from "./types";

/** A Survey is about to close on its last day and the day before. */
const CLOSING_SOON_DAYS = 1;

export interface SurveyTiming {
  text: string;
  /** Only "soon" is drawn in colour; "past" reads quieter. */
  tone: "soon" | "plain" | "past";
}

export interface SurveyTimingInput {
  state: SurveyState;
  opensOn: string;
  closesOn: string | null;
  /** The Israel day it was closed before its time. */
  closedOn: string | null;
}

function openTiming(closesOn: string | null, today: string): SurveyTiming {
  if (closesOn === null) return { text: "פתוח, בלי תאריך סגירה", tone: "plain" };
  const days = daysBetween(today, closesOn);
  if (days > CLOSING_SOON_DAYS) return { text: `נסגר ב-${shortDate(closesOn)}`, tone: "plain" };
  return { text: days <= 0 ? "נסגר היום" : "נסגר מחר", tone: "soon" };
}

/** Where a Survey stands, in words: "נסגר מחר", "הסתיים ב-30.11". */
export function surveyTiming({ state, opensOn, closesOn, closedOn }: SurveyTimingInput, today: string): SurveyTiming {
  switch (state) {
    case "draft":
      return { text: "טיוטה, עוד לא נשלח", tone: "plain" };
    case "scheduled":
      return { text: `ייפתח ב-${shortDate(opensOn)}`, tone: "plain" };
    case "open":
      return openTiming(closesOn, today);
    case "ended": {
      const day = closedOn ?? closesOn;
      return { text: day === null ? "הסתיים" : `הסתיים ב-${shortDate(day)}`, tone: "past" };
    }
  }
}

/** How many Surveys each of the list's filters shows. */
export function listFilterCounts(states: readonly SurveyState[]): Record<SurveyListFilter, number> {
  const count = (filter: SurveyListFilter) => states.filter((state) => matchesListFilter(state, filter)).length;
  return Object.fromEntries(SURVEY_LIST_FILTERS.map((filter) => [filter, count(filter)])) as Record<
    SurveyListFilter,
    number
  >;
}
