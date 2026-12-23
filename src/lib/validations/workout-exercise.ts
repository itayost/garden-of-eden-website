import { z } from "zod";

import {
  EQUIPMENT_KIND_KEYS,
  MOVEMENT_PATTERN_KEYS,
} from "@/features/workouts/lib/exercise-options";
import { UUID_REGEX } from "@/lib/validations/common";
import { videoUrlProblem } from "@/lib/workouts/video-url";
import {
  distanceMSchema,
  durationSecondsSchema,
  optionalNumber,
  repsSchema,
  setsSchema,
  weightKgSchema,
} from "@/lib/validations/measures";

/** An empty field is null, so a cleared one is cleared in the database too. */
const optionalText = (max: number, message: string) =>
  z
    .string()
    .nullish()
    .transform((value) => value?.trim() || null)
    .refine((value) => value === null || value.length <= max, { message });

const restSecondsSchema = optionalNumber(0, 3600, "זמן מנוחה לא תקין").transform((value) =>
  value === null ? null : Math.trunc(value),
);

/**
 * Validation schema for workout exercise create/update operations.
 */
export const exerciseSchema = z
  .object({
    main_category: z
      .string()
      .trim()
      .min(1, "נדרשת קטגוריה")
      .max(120, "שם קטגוריה ארוך מדי"),
    name_he: optionalText(200, "שם בעברית ארוך מדי"),
    name_en: optionalText(200, "שם באנגלית ארוך מדי"),
    movement_pattern: z.enum(MOVEMENT_PATTERN_KEYS, "דפוס תנועה לא מוכר").nullable(),
    level: z.union([z.literal(1), z.literal(2), z.literal(3)], "רמה לא מוכרת").nullable(),
    equipment_kinds: z
      .array(z.enum(EQUIPMENT_KIND_KEYS, "ציוד לא מוכר"))
      .transform((kinds) => [...new Set(kinds)]),
    // Structured link to the equipment catalog (QR scan matching).
    equipment_id: z
      .string()
      .regex(UUID_REGEX, "מזהה ציוד לא תקין")
      .nullable()
      .optional(),
    cues_he: optionalText(1000, "הוראות ביצוע ארוכות מדי"),
    goal_he: optionalText(500, "תיאור מטרה ארוך מדי"),
    // A YouTube or Vimeo link the workout page opens (online track, stage 3).
    video_url: z
      .string()
      .nullish()
      .transform((value) => value?.trim() || null)
      .superRefine((value, ctx) => {
        const problem = value ? videoUrlProblem(value) : null;
        if (problem) ctx.addIssue({ code: "custom", message: problem });
      }),
    default_sets: setsSchema,
    // In words, for an exercise on no machine: "8-10", "RPE 7", "3-1-1".
    default_reps_he: optionalText(40, "חזרות: עד 40 תווים"),
    default_load_he: optionalText(40, "עומס: עד 40 תווים"),
    default_tempo: optionalText(20, "טמפו: עד 20 תווים"),
    default_rest_seconds: restSecondsSchema,
    // Per-exercise overrides of the machine's defaults. Empty means inherit:
    // a cable tower hosts three exercises with three different rep schemes.
    default_reps: repsSchema,
    default_weight_kg: weightKgSchema,
    default_duration_seconds: durationSecondsSchema,
    default_distance_m: distanceMSchema,
  })
  .refine((exercise) => exercise.name_he !== null || exercise.name_en !== null, {
    path: ["name_he"],
    message: "נדרש שם, בעברית או באנגלית",
  });

/**
 * What the form submits. `z.input`, not `z.infer`: the measure fields accept
 * "" off a text input and only become `number | null` after parsing.
 */
export type ExerciseInput = z.input<typeof exerciseSchema>;

/** What the action receives after a successful parse. */
export type ExerciseParsed = z.output<typeof exerciseSchema>;
