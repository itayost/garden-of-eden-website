import { ADULT_AGE, ageOn } from "@/features/parent-phone/lib/prompt";
import { SINGLE_LINE } from "@/lib/validations/enrollment";
import type { IntakeAnswers, IntakeSignature } from "./types";

const NAME_MIN = 2;
const NAME_MAX = 120;

/** The birth date the parent rule goes by: the profile's, else the one typed in the intake. */
export const effectiveBirthdate = (profileBirthdate: string | null, answers: IntakeAnswers): string | null =>
  profileBirthdate ?? (typeof answers.birthdate === "string" ? answers.birthdate : null);

/** A parent signs too while the player is under 18, as on the /join agreement; no birth date counts as under 18. */
export const needsParentSignature = (birthdate: string | null, today: string): boolean =>
  birthdate === null || ageOn(birthdate, today) < ADULT_AGE;

const nameProblem = (name: string, who: string): string | null => {
  const length = name.trim().length;
  if (length < NAME_MIN) return `צריך להקליד את השם המלא של ${who}`;
  if (length > NAME_MAX) return "השם ארוך מדי";
  // As on the /join signature (agreement-sign.ts): a name is one line.
  return SINGLE_LINE.test(name.trim()) ? null : "שם בשורה אחת";
};

/** Why the typed signatures cannot be taken, or null. */
export function signatureProblem(signature: IntakeSignature, birthdate: string | null, today: string): string | null {
  return (
    nameProblem(signature.playerName, "השחקן") ??
    (needsParentSignature(birthdate, today) ? nameProblem(signature.parentName, "ההורה") : null)
  );
}
