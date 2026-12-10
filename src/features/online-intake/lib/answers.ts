import { WEEK_ACTIVITY_OPTIONS } from "../../../../content/online-intake";
import { ageOn } from "@/features/parent-phone/lib/prompt";
import { isValidDateString } from "@/lib/validations/common";
import type {
  AnswerValue,
  InjuryRow,
  IntakeAnswers,
  IntakeContent,
  IntakeQuestion,
  IntakeStep,
  RateRow,
  WeekDay,
} from "./types";

/** Lengths a typed answer may take; the server cuts nothing and refuses longer text. */
export const INTAKE_LIMITS = {
  text: 200,
  long: 2000,
  injuries: 10,
  rateNote: 200,
} as const;

/** What the trainee's profile already says, so the form does not ask it again. */
export interface IntakeContext {
  readonly hasBirthdate: boolean;
  /** Today's Israel day, YYYY-MM-DD: a typed birth date must fit an age the academy trains. */
  readonly today: string;
}

/** The ages a typed birth date may give; outside them it is a typing mistake. */
export const BIRTHDATE_AGES = { min: 5, max: 60 } as const;

/** Whether a typed birth date gives an age between BIRTHDATE_AGES on today. */
export function plausibleBirthdate(birthdate: string, today: string): boolean {
  const age = ageOn(birthdate, today);
  return age >= BIRTHDATE_AGES.min && age <= BIRTHDATE_AGES.max;
}

export interface IntakeProblem {
  readonly questionId: string;
  readonly message: string;
}

export const allQuestions = (content: IntakeContent): IntakeQuestion[] =>
  content.steps.flatMap(stepQuestions);

export const stepQuestions = (step: IntakeStep): IntakeQuestion[] =>
  step.sections.flatMap((section) => section.questions);

/** The answer of a single or yes/no question, or the picks of a multi question, as values. */
function chosenValues(value: AnswerValue | undefined): readonly string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value) && value.every((v) => typeof v === "string")) return value as readonly string[];
  return [];
}

/** Whether a question is asked, given the answers so far and what the profile knows. */
export function isAsked(question: IntakeQuestion, answers: IntakeAnswers, context: IntakeContext): boolean {
  if (question.id === "birthdate" && context.hasBirthdate) return false;
  if (!question.showIf) return true;
  const chosen = chosenValues(answers[question.showIf.question]);
  return question.showIf.anyOf.some((value) => chosen.includes(value));
}

const optionValues = (question: { options: readonly { value: string }[] }) => question.options.map((o) => o.value);
const cleanText = (value: unknown, max: number): string | null =>
  typeof value === "string" && value.trim().length <= max ? value.trim() : null;
const cleanNumber = (value: unknown, min: number, max: number): number | null =>
  typeof value === "number" && Number.isFinite(value) && value >= min && value <= max ? value : null;
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const WEEK_ACTIVITIES: readonly string[] = ["", ...optionValues({ options: WEEK_ACTIVITY_OPTIONS })];

function cleanWeek(value: unknown): WeekDay[] | null {
  if (!Array.isArray(value) || value.length !== 7) return null;
  const days = value.map((day): WeekDay | null => {
    if (!isRecord(day)) return null;
    const what = typeof day.what === "string" && WEEK_ACTIVITIES.includes(day.what) ? day.what : day.what == null ? "" : null;
    const minutes = day.minutes === null || day.minutes === undefined ? null : cleanNumber(day.minutes, 0, 600);
    const intensity = day.intensity === null || day.intensity === undefined ? null : cleanNumber(day.intensity, 1, 10);
    if (what === null) return null;
    if (day.minutes != null && minutes === null) return null;
    if (day.intensity != null && intensity === null) return null;
    return { what, minutes, intensity };
  });
  return days.every((d): d is WeekDay => d !== null) ? days : null;
}

const INJURY_FIELDS = ["what", "side", "when", "timeOut", "treatment", "fullyBack"] as const;

function cleanInjuries(value: unknown): InjuryRow[] | null {
  if (!Array.isArray(value)) return null;
  const rows = value.map((row): InjuryRow | null => {
    if (!isRecord(row)) return null;
    const fields = INJURY_FIELDS.map((field) => cleanText(row[field] ?? "", INTAKE_LIMITS.text));
    if (fields.some((f) => f === null)) return null;
    const [what, side, when, timeOut, treatment, fullyBack] = fields as string[];
    return { what, side, when, timeOut, treatment, fullyBack };
  });
  if (!rows.every((r): r is InjuryRow => r !== null)) return null;
  // A row with nothing typed is an empty line the form left: drop it before counting.
  const filled = rows.filter((row) => INJURY_FIELDS.some((field) => row[field] !== ""));
  return filled.length <= INTAKE_LIMITS.injuries ? filled : null;
}

function cleanRates(value: unknown, question: Extract<IntakeQuestion, { kind: "rate" }>): Record<string, RateRow> | null {
  if (!isRecord(value)) return null;
  const rows: Record<string, RateRow> = {};
  for (const row of question.rows) {
    const raw = value[row.value];
    if (raw === undefined) continue;
    if (!isRecord(raw)) return null;
    const score = raw.score === null || raw.score === undefined ? null : cleanNumber(raw.score, question.min, question.max);
    const note = cleanText(raw.note ?? "", INTAKE_LIMITS.rateNote);
    if ((raw.score != null && score === null) || note === null) return null;
    rows[row.value] = { score, note };
  }
  return rows;
}

/** One answer in its stored shape, or null when it does not fit the question. */
export function cleanAnswer(question: IntakeQuestion, value: unknown): AnswerValue | null {
  switch (question.kind) {
    case "text":
      return cleanText(value, INTAKE_LIMITS.text);
    case "long":
      return cleanText(value, INTAKE_LIMITS.long);
    case "number":
      return cleanNumber(value, question.min, question.max);
    case "scale":
      return cleanNumber(value, question.min, question.max) !== null && Number.isInteger(value) ? (value as number) : null;
    case "date":
      return typeof value === "string" && isValidDateString(value) ? value : null;
    case "yesno":
      return value === "yes" || value === "no" ? value : null;
    case "single":
      return typeof value === "string" && optionValues(question).includes(value) ? value : null;
    case "multi": {
      if (!Array.isArray(value)) return null;
      const allowed = optionValues(question);
      const picks = value.filter((v): v is string => typeof v === "string");
      if (picks.length !== value.length || picks.some((v) => !allowed.includes(v))) return null;
      return [...new Set(picks)];
    }
    case "rank": {
      if (!Array.isArray(value) || value.length > question.picks) return null;
      const allowed = optionValues(question);
      const picks = value.filter((v): v is string => typeof v === "string" && allowed.includes(v));
      return picks.length === value.length && new Set(picks).size === picks.length ? picks : null;
    }
    case "rate":
      return cleanRates(value, question);
    case "week":
      return cleanWeek(value);
    case "injuries":
      return cleanInjuries(value);
  }
}

/** Whether an answer says nothing: an empty text, list or table. */
export function isBlank(question: IntakeQuestion, value: AnswerValue | undefined): boolean {
  if (value === undefined || value === "") return true;
  if (question.kind === "week") return (value as readonly WeekDay[]).every((d) => d.what === "");
  if (question.kind === "rank") return (value as readonly string[]).length < question.picks;
  if (question.kind === "rate") {
    const rows = value as Readonly<Record<string, RateRow>>;
    return question.rows.some((row) => rows[row.value]?.score == null);
  }
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

const REQUIRED_MESSAGE: Partial<Record<IntakeQuestion["kind"], string>> = {
  rank: "צריך לבחור 3 מטרות לפי הסדר",
  rate: "צריך לתת ציון בכל שורה",
  week: "צריך למלא לפחות יום אחד",
};

/** The questions among these that are asked and still need an answer. */
export function missingAnswers(
  questions: readonly IntakeQuestion[],
  answers: IntakeAnswers,
  context: IntakeContext,
): IntakeProblem[] {
  return questions
    .filter((q) => !q.optional && isAsked(q, answers, context) && isBlank(q, answers[q.id]))
    .map((q) => ({ questionId: q.id, message: REQUIRED_MESSAGE[q.kind] ?? "צריך לענות על השאלה" }));
}

/**
 * The answers as they will be stored, from whatever the browser sent: only
 * known questions that are asked, each in its shape. A problem names the
 * first question that does not fit or is missing.
 */
export function parseAnswers(
  content: IntakeContent,
  raw: unknown,
  context: IntakeContext,
): { answers: IntakeAnswers } | { problem: IntakeProblem } {
  if (!isRecord(raw)) return { problem: { questionId: "", message: "התשובות לא התקבלו" } };
  const questions = allQuestions(content);
  const answers: Record<string, AnswerValue> = {};
  for (const question of questions) {
    const value = raw[question.id];
    if (value === undefined || value === null) continue;
    const clean = cleanAnswer(question, value);
    if (clean === null) return { problem: { questionId: question.id, message: "התשובה לא תקינה" } };
    if (question.id === "birthdate" && !plausibleBirthdate(clean as string, context.today)) {
      return { problem: { questionId: question.id, message: "תאריך הלידה לא נראה נכון" } };
    }
    answers[question.id] = clean;
  }
  // A question hidden by an earlier answer keeps nothing it was given before.
  const asked = Object.fromEntries(
    questions.filter((q) => q.id in answers && isAsked(q, answers, context)).map((q) => [q.id, answers[q.id]]),
  );
  const missing = missingAnswers(questions, asked, context);
  return missing.length > 0 ? { problem: missing[0] } : { answers: asked };
}
