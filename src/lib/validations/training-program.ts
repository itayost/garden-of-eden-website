import { z } from "zod";

import { DAY_LABELS } from "@/lib/schedule/training-week";
import { isValidDateString } from "@/lib/validations/common";
import {
  blocksHoldRows,
  blocksSchema,
  MAX_EXERCISES_PER_SESSION,
  optionalText,
  sessionExerciseSchema,
  uuidSchema,
} from "@/lib/validations/training-session";
import {
  MAX_PROGRAM_GOAL,
  MAX_PROGRAM_NAME,
  MAX_PROGRAM_WEEKS,
  MAX_WEEK_NOTE,
  PROGRAM_STARTS,
  weekIndexOf,
} from "@/lib/workouts/program-draft";

const BLOCK_MISSING = { message: "תרגיל שייך לבלוק שלא קיים", path: ["blocks"] };
const MAX_DAYS = MAX_PROGRAM_WEEKS * 7;

const dateSchema = z.string().refine(isValidDateString, "תאריך לא תקין");
const nameSchema = z
  .string()
  .trim()
  .min(1, "צריך שם לתוכנית")
  .max(MAX_PROGRAM_NAME, `השם ארוך מדי (עד ${MAX_PROGRAM_NAME} תווים)`);
const weeksSchema = z
  .number("כמה שבועות?")
  .int("מספר שבועות לא תקין")
  .min(1, "לפחות שבוע אחד")
  .max(MAX_PROGRAM_WEEKS, `עד ${MAX_PROGRAM_WEEKS} שבועות`);
const trainingDaysSchema = z
  .array(z.number().int().min(0).max(6))
  .min(1, "צריך לבחור לפחות יום אימון אחד")
  .transform((days) => [...new Set(days)].sort((a, b) => a - b));
const weekNotesSchema = z
  .array(z.string().trim().max(MAX_WEEK_NOTE, `ההערה ארוכה מדי (עד ${MAX_WEEK_NOTE} תווים)`))
  .max(MAX_PROGRAM_WEEKS);

/** What a trainee's program and a program template both have. */
const describedSchema = z.object({
  name: nameSchema,
  goal: optionalText(MAX_PROGRAM_GOAL),
  weeks: weeksSchema,
  startsFrom: z.enum(PROGRAM_STARTS),
});

const frameSchema = describedSchema.extend({
  id: uuidSchema.nullable(),
  startsOn: dateSchema,
  trainingDays: trainingDaysSchema,
  weekNotes: weekNotesSchema,
});

const exercisesSchema = <T extends z.ZodType>(row: T) =>
  z.array(row).min(1, "אין תרגילים ביום הזה").max(MAX_EXERCISES_PER_SESSION, `עד ${MAX_EXERCISES_PER_SESSION} תרגילים באימון`);

const daySchema = z
  .object({
    date: dateSchema,
    label: z.enum(DAY_LABELS, "סוג יום לא מוכר").nullable(),
    blocks: blocksSchema,
    exercises: exercisesSchema(
      sessionExerciseSchema.extend({
        /** The stored row it edits, so what the trainee logged on it stays. */
        id: uuidSchema.nullish().transform((v) => v ?? null),
      }),
    ),
  })
  .refine(blocksHoldRows, BLOCK_MISSING);

export const saveProgramSchema = z
  .object({
    traineeId: uuidSchema,
    /** Null for a week in no program. */
    program: frameSchema.nullable(),
    days: z.array(daySchema).max(MAX_DAYS),
    removed: z.array(uuidSchema).max(MAX_DAYS),
  })
  .refine(({ days }) => new Set(days.map((day) => day.date)).size === days.length, "אותו יום נשלח פעמיים")
  .refine(
    ({ program, days }) => {
      const frame = program ?? (days[0] && { startsOn: days[0].date, weeks: 1 });
      return !frame || days.every((day) => weekIndexOf(frame, day.date) !== null);
    },
    "יום מחוץ לשבועות של התוכנית",
  );

export const openProgramSchema = describedSchema.extend({
  traineeId: uuidSchema,
  startsOn: dateSchema,
  trainingDays: trainingDaysSchema,
  /** The program template its workouts are copied from. */
  templateId: uuidSchema.nullable(),
});

export const saveProgramTemplateSchema = describedSchema.extend({
  id: uuidSchema.nullable(),
  daysPerWeek: z.number().int().min(1).max(7),
  weekNotes: weekNotesSchema,
  days: z
    .array(
      z
        .object({
          week: z.number().int().min(0).max(MAX_PROGRAM_WEEKS - 1),
          index: z.number().int().min(0).max(6),
          blocks: blocksSchema,
          exercises: exercisesSchema(sessionExerciseSchema),
        })
        .refine(blocksHoldRows, BLOCK_MISSING),
    )
    .min(1, "אין עדיין אימונים בתבנית")
    .max(MAX_DAYS),
});

export type SaveProgramInput = z.input<typeof saveProgramSchema>;
export type OpenProgramInput = z.input<typeof openProgramSchema>;
export type SaveProgramTemplateInput = z.input<typeof saveProgramTemplateSchema>;

/** The first thing wrong, in its own words. */
export const firstProblem = (error: z.ZodError) => error.issues[0]?.message ?? "אימות הנתונים נכשל";
