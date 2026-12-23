import type { EnrollmentInput } from "@/lib/validations/enrollment";
import type { SignAgreementInput } from "@/lib/validations/agreement-sign";

/**
 * What the details screen asks, in screen order. Checked before the signing
 * screen opens; everything else in the schemas belongs to that second screen.
 */
export const ENROLLMENT_DETAILS = [
  "childName",
  "childBirthdate",
  "childGender",
  "loginPhone",
  "medicalNotes",
  "parentName",
  "parentIdNumber",
  "payerPhone",
  "email",
  "emergencyContactName",
  "emergencyContactPhone",
] as const satisfies readonly (keyof EnrollmentInput)[];

export const SIGN_DETAILS = [
  "parentName",
  "parentIdNumber",
  "parentEmail",
  "childBirthdate",
  "childGender",
  "medicalNotes",
  "emergencyContactName",
  "emergencyContactPhone",
] as const satisfies readonly (keyof SignAgreementInput)[];

/**
 * The typed details without the declarations and the signature: kept when the
 * parent goes back to pick another plan, which is signed for anew.
 */
export function detailsOf(values: EnrollmentInput): Partial<EnrollmentInput> {
  return Object.fromEntries(ENROLLMENT_DETAILS.map((name) => [name, values[name]]));
}
