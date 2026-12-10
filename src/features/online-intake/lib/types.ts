/**
 * The online intake questionnaire's shapes (owner, 2026-12-10). The questions
 * live as content in content/online-intake.ts so Eden can reword them; a
 * change of wording bumps INTAKE_VERSION, and every stored intake keeps the
 * version it was answered on.
 */

export interface IntakeOption {
  readonly value: string;
  readonly label: string;
}

/** Shows a question only when another one has one of these answers. */
export interface ShowIf {
  readonly question: string;
  readonly anyOf: readonly string[];
}

interface QuestionBase {
  /** Stable key in the stored answers; never reuse one for another meaning. */
  readonly id: string;
  readonly label: string;
  readonly help?: string;
  readonly optional?: boolean;
  readonly showIf?: ShowIf;
}

export type IntakeQuestion =
  | (QuestionBase & { readonly kind: "text" | "long" })
  | (QuestionBase & { readonly kind: "number"; readonly min: number; readonly max: number; readonly unit?: string })
  | (QuestionBase & { readonly kind: "date" })
  | (QuestionBase & { readonly kind: "yesno" })
  | (QuestionBase & { readonly kind: "scale"; readonly min: number; readonly max: number })
  | (QuestionBase & { readonly kind: "single" | "multi"; readonly options: readonly IntakeOption[] })
  | (QuestionBase & { readonly kind: "rank"; readonly options: readonly IntakeOption[]; readonly picks: number })
  | (QuestionBase & { readonly kind: "rate"; readonly rows: readonly IntakeOption[]; readonly min: number; readonly max: number })
  | (QuestionBase & { readonly kind: "week" })
  | (QuestionBase & { readonly kind: "injuries" });

export type QuestionKind = IntakeQuestion["kind"];

export interface IntakeSection {
  readonly id: string;
  readonly title: string;
  readonly intro?: string;
  /** The coach appendix's note for this part, shown only to staff. */
  readonly coachHint?: string;
  readonly questions: readonly IntakeQuestion[];
}

/** One screen of the form: a part of the questionnaire. */
export interface IntakeStep {
  readonly title: string;
  readonly sections: readonly IntakeSection[];
}

export interface IntakeContent {
  readonly version: string;
  readonly intro: readonly string[];
  readonly steps: readonly IntakeStep[];
  readonly declaration: string;
  readonly thanks: string;
}

/** One day of the team's usual week (question 5). */
export interface WeekDay {
  readonly what: string;
  readonly minutes: number | null;
  readonly intensity: number | null;
}

/** One injury of the last 3 years (question 9). */
export interface InjuryRow {
  readonly what: string;
  readonly side: string;
  readonly when: string;
  readonly timeOut: string;
  readonly treatment: string;
  readonly fullyBack: string;
}

export interface RateRow {
  readonly score: number | null;
  readonly note: string;
}

export type AnswerValue =
  | string
  | number
  | boolean
  | readonly string[]
  | readonly WeekDay[]
  | readonly InjuryRow[]
  | Readonly<Record<string, RateRow>>;

export type IntakeAnswers = Readonly<Record<string, AnswerValue>>;

/** The declaration at the end: typed names stand as signatures, as on /join. */
export interface IntakeSignature {
  readonly playerName: string;
  /** Required under 18. */
  readonly parentName: string;
}
