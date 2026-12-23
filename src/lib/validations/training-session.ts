import { z } from "zod";

import { isValidDateString, UUID_REGEX } from "@/lib/validations/common";
import {
  distanceMSchema,
  durationSecondsSchema,
  optionalNumber,
  repsSchema,
  setsSchema,
  weightKgSchema,
} from "@/lib/validations/measures";
import {
  BLOCK_TYPE_KEYS,
  MAX_BLOCK_MINUTES,
  MAX_BLOCK_NAME,
  MAX_BLOCKS,
  MAX_REST_SECONDS,
  MAX_ROUNDS,
  MAX_TEMPO_LENGTH,
} from "@/lib/workouts/blocks";

export const MAX_TEXT_LENGTH = 300;
/** Guardrail; a daily session for this age group is a handful of exercises. */
export const MAX_EXERCISES_PER_SESSION = 40;

export const uuidSchema = z.string().regex(UUID_REGEX, "מזהה לא תקין");

const dateSchema = z.string().refine(isValidDateString, "תאריך לא תקין");

/** Trims, then treats an empty string as "no value" so the DB stores NULL. */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `הטקסט ארוך מדי (מקסימום ${max} תווים)`)
    .transform((v) => (v === "" ? null : v))
    .nullish()
    .transform((v) => v ?? null);

/** A whole number off a form field, or null when it was left empty. */
const wholeNumber = (min: number, max: number, message: string) =>
  optionalNumber(min, max, message)
    .refine((v) => v === null || Number.isInteger(v), { message })
    .optional()
    .transform((v) => v ?? null);

/**
 * One prescribed exercise row. Shared with the session-template schema: the
 * row shape is identical by design, and a second copy would drift.
 */
export const sessionExerciseSchema = z.object({
  exerciseId: uuidSchema,
  targetSets: setsSchema,
  // Free text stays: "8-10" and "עד כשל" are not numbers and should not have
  // to be. The numeric fields below sit beside them, not instead of them, and
  // are what make an actual-vs-target comparison possible.
  targetReps: optionalText(MAX_TEXT_LENGTH),
  targetLoad: optionalText(MAX_TEXT_LENGTH),
  targetRepsNum: repsSchema,
  targetWeightKg: weightKgSchema,
  targetDurationSeconds: durationSecondsSchema,
  targetDistanceM: distanceMSchema,
  notes: optionalText(MAX_TEXT_LENGTH),
  tempo: optionalText(MAX_TEMPO_LENGTH),
  restSeconds: wholeNumber(0, MAX_REST_SECONDS, "זמן מנוחה לא תקין"),
  blockIndex: z.number().int().min(0).max(MAX_BLOCKS - 1).default(0),
});

const blockSchema = z.object({
  name: z.string().trim().max(MAX_BLOCK_NAME, `שם הבלוק ארוך מדי (מקסימום ${MAX_BLOCK_NAME} תווים)`),
  type: z.enum(BLOCK_TYPE_KEYS),
  rounds: wholeNumber(1, MAX_ROUNDS, "מספר סבבים לא תקין"),
  minutes: wholeNumber(1, MAX_BLOCK_MINUTES, "מספר דקות לא תקין"),
});

/** The blocks of a session or a template; null for a plain list of exercises. */
export const blocksSchema = z
  .array(blockSchema)
  .min(1)
  .max(MAX_BLOCKS, `אפשר עד ${MAX_BLOCKS} בלוקים`)
  .nullish()
  .transform((v) => v ?? null);

/** Every exercise must be in a block that was sent with it. */
export const blocksHoldRows = (value: {
  blocks: unknown[] | null;
  exercises: { blockIndex: number }[];
}) => value.exercises.every((row) => row.blockIndex < (value.blocks?.length ?? 1));

export const upsertSessionSchema = z
  .object({
    traineeId: uuidSchema,
    sessionDate: dateSchema,
    slotId: uuidSchema.nullish().transform((v) => v ?? null),
    notes: optionalText(MAX_TEXT_LENGTH),
    blocks: blocksSchema,
    exercises: z
      .array(
        sessionExerciseSchema.extend({
          /** The stored row it edits, so what the trainee logged on it stays. */
          id: uuidSchema.nullish().transform((v) => v ?? null),
        }),
      )
      .min(1, "יש להוסיף לפחות תרגיל אחד")
      .max(MAX_EXERCISES_PER_SESSION, "יותר מדי תרגילים באימון"),
  })
  .refine(blocksHoldRows, { message: "תרגיל שייך לבלוק שלא קיים", path: ["blocks"] });

export const sessionIdSchema = z.object({ sessionId: uuidSchema });

export type UpsertSessionInput = z.input<typeof upsertSessionSchema>;
