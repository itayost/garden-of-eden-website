import { z } from "zod";
import { branchIdListSchema } from "@/lib/validations/branch";
import { optionalParentPhoneField, requireBranchForNonAdmin } from "@/lib/validations/user-create";
import type { Profile } from "@/types/database";
import type { FieldChange } from "@/types/activity-log";
import { parseGender } from "@/lib/profile/gender";
import { optionalGenderField } from "@/lib/validations/gender";
import {
  formatPhoneToInternational,
  formatPhoneToLocal,
  isValidPhoneIL,
} from "@/lib/validations/common";

const editablePhoneSchema = z
  .string()
  .trim()
  .refine((phone) => phone === "" || isValidPhoneIL(phone), {
    message: "מספר טלפון לא תקין (פורמט: 0501234567)",
  })
  .transform((phone) =>
    phone === "" ? "" : formatPhoneToInternational(phone),
  );

export const userEditSchema = z.object({
  full_name: z
    .string()
    .min(2, "שם חייב להכיל לפחות 2 תווים")
    .max(100, "שם ארוך מדי"),

  phone: editablePhoneSchema,

  birthdate: z
    .string()
    .refine(
      (date) => {
        if (!date) return true;
        const d = new Date(date);
        if (isNaN(d.getTime())) return false;
        const age =
          (Date.now() - d.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
        return age >= 5 && age <= 100;
      },
      "תאריך לידה לא תקין (גיל 5-100)"
    )
    .or(z.literal(""))
    .optional(),

  club: z.string().max(100).optional().or(z.literal("")),

  /** "" is not set and is stored as null; absent leaves the stored value alone. */
  gender: optionalGenderField.optional(),

  /**
   * The parent's phone; "" clears it. Absent leaves the stored value alone:
   * the form sends it only when edited, since the trainee page's health card
   * edits the same column.
   */
  guardian_phone: optionalParentPhoneField.optional(),

  role: z.enum(["trainee", "trainer", "admin"]),

  is_active: z.boolean(),

  branch_ids: branchIdListSchema,

  /** Branches a trainer manages (a Branch manager); a subset of branch_ids. */
  managed_branch_ids: branchIdListSchema,
})
  .superRefine(requireBranchForNonAdmin)
  .superRefine((value, ctx) => {
    if (value.managed_branch_ids.length === 0) return;
    if (value.role !== "trainer") {
      ctx.addIssue({ code: "custom", path: ["managed_branch_ids"], message: "רק מאמן יכול לנהל סניף" });
      return;
    }
    if (value.managed_branch_ids.some((id) => !value.branch_ids.includes(id))) {
      ctx.addIssue({ code: "custom", path: ["managed_branch_ids"], message: "אפשר לנהל רק סניף שהמשתמש שייך אליו" });
    }
  });

export type UserEditFormData = z.infer<typeof userEditSchema>;

// Helper to extract default values from profile
export function getUserEditDefaults(
  profile: Profile,
  branchIds: readonly string[] = [],
  managedBranchIds: readonly string[] = [],
): UserEditFormData {
  return {
    full_name: profile.full_name || "",
    phone: formatPhoneToLocal(profile.phone),
    birthdate: profile.birthdate || "",
    club: profile.club || "",
    gender: parseGender(profile.gender) ?? "",
    guardian_phone: formatPhoneToLocal(profile.guardian_phone),
    role: profile.role ?? "trainee", // the column default; the column has no NOT NULL yet
    is_active: profile.is_active, // No fallback - DB enforces NOT NULL DEFAULT TRUE
    branch_ids: [...branchIds],
    managed_branch_ids: [...managedBranchIds],
  };
}

// Helper to detect changes for activity log
export function getFieldChanges(
  original: Profile,
  updated: UserEditFormData
): FieldChange[] {
  const changes: FieldChange[] = [];

  if (original.full_name !== updated.full_name) {
    changes.push({
      field: "full_name",
      old_value: original.full_name,
      new_value: updated.full_name,
    });
  }

  // Normalize empty string to null for comparison
  const originalPhone = original.phone
    ? formatPhoneToInternational(original.phone)
    : null;
  const updatedPhone = updated.phone
    ? formatPhoneToInternational(updated.phone)
    : null;
  if (originalPhone !== updatedPhone) {
    changes.push({
      field: "phone",
      old_value: original.phone,
      new_value: updatedPhone,
    });
  }

  // Normalize empty string to null for comparison
  const originalBirthdate = original.birthdate || null;
  const updatedBirthdate = updated.birthdate || null;
  if (originalBirthdate !== updatedBirthdate) {
    changes.push({
      field: "birthdate",
      old_value: original.birthdate,
      new_value: updated.birthdate || null,
    });
  }

  const originalClub = original.club || null;
  const updatedClub = updated.club || null;
  if (originalClub !== updatedClub) {
    changes.push({
      field: "club",
      old_value: original.club,
      new_value: updated.club || null,
    });
  }

  const originalGender = original.gender ?? null;
  const updatedGender = updated.gender || null;
  if (updated.gender !== undefined && originalGender !== updatedGender) {
    changes.push({
      field: "gender",
      old_value: originalGender,
      new_value: updatedGender,
    });
  }

  if (updated.guardian_phone !== undefined) {
    const originalParent = original.guardian_phone?.trim()
      ? formatPhoneToInternational(original.guardian_phone)
      : null;
    const updatedParent = updated.guardian_phone || null;
    if (originalParent !== updatedParent) {
      changes.push({
        field: "guardian_phone",
        old_value: original.guardian_phone ?? null,
        new_value: updatedParent,
      });
    }
  }

  if (original.role !== updated.role) {
    changes.push({
      field: "role",
      old_value: original.role,
      new_value: updated.role,
    });
  }

  if (original.is_active !== updated.is_active) {
    changes.push({
      field: "is_active",
      old_value: original.is_active,
      new_value: updated.is_active,
    });
  }

  return changes;
}

// Helper to determine the action type based on changes
export function getActionType(changes: FieldChange[]): string {
  const isActiveChange = changes.find((c) => c.field === "is_active");
  if (isActiveChange) {
    return isActiveChange.new_value ? "user_activated" : "user_deactivated";
  }

  const roleChange = changes.find((c) => c.field === "role");
  if (roleChange) {
    return "role_changed";
  }

  return "user_updated";
}
