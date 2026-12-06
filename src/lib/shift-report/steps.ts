/**
 * What stops each step of the Shift report form, and what the server refuses
 * to save. Pure.
 *
 * Each step check lists every problem of its step, each tied to the field it
 * is about, so the form can show it beside that field. The server runs the
 * same checks again in saveRefusal(), never trusting the browser alone.
 */

import { isValidUUID } from "@/lib/validations/common";
import {
  MAX_TRAINING_STARS,
  MIN_TRAINING_STARS,
  TRAINEE_EXCEPTION_KINDS,
  type ExceptionKind,
  type ShiftReportFormData,
} from "@/lib/validations/shift-report";
import { isEditableReportDate } from "./report-date";

type TraineeExceptionKind = (typeof TRAINEE_EXCEPTION_KINDS)[number];

/** The fields a problem can point at; each is an element id in the form (`report-field-<field>`). */
export type ReportField =
  | "stars"
  | "has_exceptions"
  | "exception_kinds"
  | `${TraineeExceptionKind}_trainees`
  | `${ExceptionKind}_text`
  | "facility_problem";

export interface ReportProblem {
  field: ReportField;
  message: string;
}

/** The most trainees one report may name: well above a full day of slots. */
export const MAX_REPORT_TRAINEES = 60;

export function stepOneProblems(form: ShiftReportFormData): ReportProblem[] {
  if (form.trainee_ids.length === 0) return [];
  const stars = form.star_ids.filter((id) => form.trainee_ids.includes(id));
  if (stars.length > MAX_TRAINING_STARS) return [{ field: "stars", message: "אפשר לבחור עד שני כוכבי אימון" }];
  if (stars.length < MIN_TRAINING_STARS) {
    return [{ field: "stars", message: "צריך לבחור כוכב אימון אחד או שניים" }];
  }
  return [];
}

function exceptionProblems(form: ShiftReportFormData): ReportProblem[] {
  if (form.has_exceptions === null) {
    return [{ field: "has_exceptions", message: "צריך לענות: קרה משהו שהצוות צריך לדעת?" }];
  }
  if (!form.has_exceptions) return [];
  if (form.exception_kinds.length === 0) return [{ field: "exception_kinds", message: "צריך לבחור מה קרה" }];

  return form.exception_kinds.flatMap((kind): ReportProblem[] => {
    const entry = form.exceptions[kind];
    const missingText = entry.text.trim() === "";
    if (kind === "parents") {
      return missingText ? [{ field: "parents_text", message: "צריך לכתוב מה קרה עם ההורים או המבקרים" }] : [];
    }
    const named = entry.traineeIds.filter((id) => form.trainee_ids.includes(id));
    return [
      ...(named.length === 0 ? [{ field: `${kind}_trainees` as const, message: "צריך לבחור מי מהמתאמנים" }] : []),
      ...(missingText ? [{ field: `${kind}_text` as const, message: "צריך לכתוב מה קרה" }] : []),
    ];
  });
}

export function stepTwoProblems(form: ShiftReportFormData): ReportProblem[] {
  const facility: ReportProblem[] =
    !form.facility_ok && form.facility_problem.trim() === ""
      ? [{ field: "facility_problem", message: "צריך לסמן שהמתקן נשאר נקי, או לכתוב מה הבעיה" }]
      : [];
  return [...exceptionProblems(form), ...facility];
}

/** The first step (0 or 1) with a problem, or null when the report is ready to send. */
export function firstProblemStep(form: ShiftReportFormData): 0 | 1 | null {
  if (stepOneProblems(form).length > 0) return 0;
  if (stepTwoProblems(form).length > 0) return 1;
  return null;
}

export type SaveRefusalCode = "invalid" | "out_of_window";

export interface SaveRefusal {
  code: SaveRefusalCode;
  message: string;
  problems?: ReportProblem[];
}

function hasBadIds(ids: readonly string[]): boolean {
  return ids.some((id) => !isValidUUID(id));
}

/**
 * Why the server refuses to save a parsed report, or null. `today` is
 * Israel's today, from the server's clock.
 */
export function saveRefusal(form: ShiftReportFormData, today: string): SaveRefusal | null {
  if (!isEditableReportDate(form.report_date, today)) {
    return {
      code: "out_of_window",
      message: "אפשר למלא דוח רק לשבעת הימים האחרונים. היום הזה כבר מחוץ לחלון.",
    };
  }

  const exceptionIds = Object.values(form.exceptions).flatMap((entry) => entry.traineeIds);
  const ids = form.trainee_ids;
  if (
    hasBadIds(ids) ||
    hasBadIds(form.star_ids) ||
    hasBadIds(exceptionIds) ||
    new Set(ids).size !== ids.length ||
    ids.length > MAX_REPORT_TRAINEES
  ) {
    return { code: "invalid", message: "רשימת המתאמנים בדוח לא תקינה. רעננו את הדף ונסו שוב." };
  }

  const problems = [...stepOneProblems(form), ...stepTwoProblems(form)];
  if (problems.length > 0) {
    return { code: "invalid", message: "יש בדוח שדות שצריך להשלים.", problems };
  }
  return null;
}
