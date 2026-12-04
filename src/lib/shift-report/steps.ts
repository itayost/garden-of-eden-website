/**
 * What stops each step of the Shift report form from moving on. Pure.
 * Each returns a Hebrew sentence for the coach, or null when the step is fine.
 */

import {
  EXCEPTION_LABELS,
  MAX_TRAINING_STARS,
  MIN_TRAINING_STARS,
  TRAINEE_EXCEPTION_KINDS,
  type ShiftReportFormData,
} from "@/lib/validations/shift-report";

export function stepOneProblem(form: ShiftReportFormData): string | null {
  if (form.trainee_ids.length === 0) return null;
  const stars = form.star_ids.filter((id) => form.trainee_ids.includes(id));
  if (stars.length > MAX_TRAINING_STARS) return "אפשר לבחור עד שני כוכבי אימון";
  if (stars.length < MIN_TRAINING_STARS) return "צריך לבחור כוכב אימון אחד או שניים";
  return null;
}

export function stepTwoProblem(form: ShiftReportFormData): string | null {
  if (form.has_exceptions === null) return "צריך לענות: קרה משהו שהצוות צריך לדעת?";
  if (form.has_exceptions) {
    if (form.exception_kinds.length === 0) return "צריך לבחור מה קרה";
    for (const kind of TRAINEE_EXCEPTION_KINDS) {
      if (!form.exception_kinds.includes(kind)) continue;
      const named = form.exceptions[kind].traineeIds.filter((id) => form.trainee_ids.includes(id));
      if (named.length === 0) return `צריך לבחור מי מהמתאמנים ב${EXCEPTION_LABELS[kind]}`;
    }
    if (form.exception_kinds.includes("parents") && form.exceptions.parents.text.trim() === "") {
      return "צריך לכתוב מה קרה עם ההורים או המבקרים";
    }
  }
  if (!form.facility_ok && form.facility_problem.trim() === "") return "צריך לכתוב מה הבעיה במתקן";
  return null;
}
