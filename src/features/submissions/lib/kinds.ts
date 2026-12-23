import type { PreWorkoutForm } from "@/types/database";
import type { MentalQuestionnaire, NutritionFormWithProfile, PostWorkoutWithTrainer } from "./types";

export const FORM_KINDS = ["pre-workout", "post-workout", "nutrition", "mental"] as const;
export type FormKind = (typeof FORM_KINDS)[number];

export const SUBMISSION_TABS = ["pre-workout", "post-workout", "nutrition", "shift-reports", "mental"] as const;
export type SubmissionTab = (typeof SUBMISSION_TABS)[number];

export const TAB_LABELS: Record<SubmissionTab, string> = {
  "pre-workout": "לפני אימון",
  "post-workout": "אחרי אימון",
  nutrition: "תזונה",
  "shift-reports": "דוחות משמרת",
  mental: "מנטליים",
};

/** The stored row of each kind, with the names it is shown with. */
export interface FormRows {
  "pre-workout": PreWorkoutForm;
  "post-workout": PostWorkoutWithTrainer;
  nutrition: NutritionFormWithProfile;
  mental: MentalQuestionnaire;
}

export const isFormKind = (value: string): value is FormKind => (FORM_KINDS as readonly string[]).includes(value);
