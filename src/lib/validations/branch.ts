import { z } from "zod";
import {
  UUID_REGEX,
  formatPhoneToInternational,
  isValidPhoneIL,
} from "@/lib/validations/common";

/** Trims, then treats an empty string as "no value" so the DB stores NULL. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `הטקסט ארוך מדי (מקסימום ${max} תווים)`)
    .transform((v) => (v === "" ? null : v))
    .nullish()
    .transform((v) => v ?? null);

export const branchSchema = z.object({
  name_he: z.string().trim().min(1, "נדרש שם סניף").max(60, "שם ארוך מדי"),
  arbox_location_name: optionalText(120),
  manager_phone: optionalText(20).refine(
    (v) => v === null || isValidPhoneIL(v),
    "מספר טלפון לא תקין",
  ).transform((v) => (v === null ? null : formatPhoneToInternational(v))),
  is_active: z.boolean().default(true),
  /** סניף אונליין: its trainees train remotely, on workouts staff build for them. */
  is_online: z.boolean().default(false),
  /** מחיר אימון בודד: what a used session on a cancelled Card costs. Empty: the 10-Card rate. */
  single_session_price_ils: z
    .number()
    .positive("המחיר חייב להיות גדול מאפס")
    .max(10_000, "מחיר לא סביר")
    .nullish()
    .transform((v) => v ?? null),
});

export type BranchInput = z.input<typeof branchSchema>;

export const branchIdListSchema = z
  .array(z.string().regex(UUID_REGEX, "מזהה סניף לא תקין"))
  .max(20, "יותר מדי סניפים");

export const reorderBranchesSchema = z.object({
  ids: branchIdListSchema.min(1, "אין סניפים לסדר"),
});
