import { assessmentSchema, type AssessmentFormData } from "@/lib/validations/assessment";
import {
  ASSESSMENT_SECTIONS,
  BODY_STRUCTURE_OPTIONS,
  COORDINATION_OPTIONS,
  LEG_POWER_OPTIONS,
  type AssessmentSectionKey,
  type PlayerAssessment,
} from "@/types/assessment";
import { SECTION_SHORT_NAMES } from "./missing-sections";

export type AssessmentField = Exclude<keyof AssessmentFormData, "assessment_date" | "kick_power_kaiser">;

/** The form as typed: every field is text, empty where nothing was entered. */
export type FormValues = Readonly<Record<AssessmentField, string>>;

export interface FormSection {
  key: AssessmentSectionKey;
  title: string;
  hint?: string;
  type: "number" | "select" | "textarea";
  fields: readonly AssessmentField[];
}

const HINTS: Partial<Record<AssessmentSectionKey, string>> = {
  sprints: "זמנים בשניות. נמוך יותר הוא מהיר יותר.",
  dribbling: "זמנים בשניות. נמוך יותר הוא מהיר יותר.",
  jumps: "מרחק וגובה בסנטימטרים.",
  agility: "בלייז ספוט הוא מספר הפגיעות בדקה, הגמישות בסנטימטרים.",
  power: "עוצמה מ-0 עד 999, ואחוזי המכשיר בזמן המבדק מ-0 עד 100.",
};

/** The form's sections. The general notes sit with the mental ones, as the last section. */
export const FORM_SECTIONS: readonly FormSection[] = ASSESSMENT_SECTIONS.map(({ key, type, fields }) => ({
  key,
  type,
  title: key === "mental" ? "מנטלי והערות" : SECTION_SHORT_NAMES[key],
  hint: HINTS[key],
  fields: (key === "mental" ? [...fields, "notes"] : fields) as AssessmentField[],
}));

export const JUDGED_OPTIONS: Partial<Record<AssessmentField, readonly { value: string; label: string }[]>> = {
  coordination: COORDINATION_OPTIONS,
  leg_power_technique: LEG_POWER_OPTIONS,
  body_structure: BODY_STRUCTURE_OPTIONS,
};

const ALL_FIELDS = FORM_SECTIONS.flatMap((section) => section.fields);
const NUMBER_FIELDS: ReadonlySet<string> = new Set(
  FORM_SECTIONS.filter((section) => section.type === "number").flatMap((section) => section.fields),
);

export function toFormValues(assessment: PlayerAssessment | null): FormValues {
  return Object.fromEntries(ALL_FIELDS.map((field) => [field, String(assessment?.[field] ?? "")])) as FormValues;
}

/** The newest value of each field among earlier assessments, newest first: a partial one hides nothing. */
export function lastValues(earlier: readonly PlayerAssessment[]): FormValues {
  const all = earlier.map(toFormValues);
  return Object.fromEntries(
    ALL_FIELDS.map((field) => [field, all.find((values) => values[field] !== "")?.[field] ?? ""]),
  ) as FormValues;
}

export const filledCount = (values: FormValues, section: FormSection) =>
  section.fields.filter((field) => values[field].trim() !== "").length;

type Parsed = { value: number | string | null } | { problem: string };

/** One field as it is stored, or why it cannot be. A comma reads as the point. */
export function parseField(field: AssessmentField, text: string): Parsed {
  const typed = text.trim();
  if (typed === "") return { value: null };
  if (!NUMBER_FIELDS.has(field)) {
    return assessmentSchema.shape[field].safeParse(typed).success
      ? { value: typed }
      : { problem: "הטקסט ארוך מדי" };
  }
  const value = Number(typed.replace(",", "."));
  if (!Number.isFinite(value)) return { problem: "צריך להיות מספר" };
  return assessmentSchema.shape[field].safeParse(value).success ? { value } : { problem: "מספר מחוץ לטווח" };
}

/** The number typed so far, for the change against the last assessment; null while it is not one. */
export function typedNumber(field: AssessmentField, text: string): number | null {
  const parsed = parseField(field, text);
  return "value" in parsed && typeof parsed.value === "number" ? parsed.value : null;
}

export interface FormChanges {
  /** What is stored differently from what is typed now. */
  changes: Partial<Record<AssessmentField, number | string | null>>;
  problems: Partial<Record<AssessmentField, string>>;
}

/** What has to be saved: only the fields that moved since the last save. */
export function formChanges(saved: FormValues, now: FormValues): FormChanges {
  const moved = ALL_FIELDS.filter((field) => saved[field].trim() !== now[field].trim()).map(
    (field) => [field, parseField(field, now[field])] as const,
  );
  return {
    changes: Object.fromEntries(moved.flatMap(([field, parsed]) => ("value" in parsed ? [[field, parsed.value]] : []))),
    problems: Object.fromEntries(
      moved.flatMap(([field, parsed]) => ("problem" in parsed ? [[field, parsed.problem]] : [])),
    ),
  };
}
