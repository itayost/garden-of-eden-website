"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { typedFrom } from "@/lib/supabase/helpers";
import { verifyAdmin, verifyAdminOrTrainer } from "./shared/verify-admin";
import {
  inferShiftPeriod,
  isMorningShiftAllowed,
  isSaturdayInIsrael,
  isWithinMorningWindow,
} from "@/lib/utils/israel-time";
import { isValidUUID } from "@/lib/validations/common";
import { resolveTimestamp } from "@/lib/utils/resolve-timestamp";
import { MAX_SHIFT_HOURS, type ShiftPeriod } from "@/lib/constants/shifts";
import {
  MORNING_ON_FRIDAY_ERROR,
  MORNING_WINDOW_ERROR,
  normalizeShiftPeriod,
} from "@/lib/validations/shift-change-requests";
import { validateOtherPurpose } from "@/lib/utils/shift-other-purpose";
import { clockInBranchProblem, pickClockInBranch } from "@/lib/branches/clock-in-branch";

type ActionResult =
  | { error: string; success?: never }
  | { success: true; error?: never };

/** The caller's own memberships, readable through RLS with the user client. */
async function loadOwnBranchIds(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
): Promise<string[]> {
  const { data } = (await typedFrom(supabase, "profile_branches")
    .select("branch_id")
    .eq("profile_id", userId)) as { data: { branch_id: string }[] | null };
  return (data ?? []).map((row) => row.branch_id);
}

export async function clockInAction(
  clientTimestamp?: string,
  branchId?: string | null,
  /**
   * The trainer could not choose a branch: a queued offline clock-in, or the
   * branch picker did not load. Never refused for a missing branch, so no
   * shift is lost; membership is still checked.
   */
  noChoice = false,
): Promise<ActionResult> {
  const result = await verifyAdminOrTrainer();
  if (result.error) return { error: result.error };
  const user = result.user!;
  const profile = result.profile!;

  // Block clock-in on Saturday (Israel time)
  if (isSaturdayInIsrael()) {
    return { error: "לא ניתן להתחיל משמרת בשבת" };
  }

  const supabase = await createClient();

  // Check for existing active shift
  const { data: existingShift } = await supabase
    .from("trainer_shifts")
    .select("id")
    .eq("trainer_id", user.id)
    .is("end_time", null)
    .maybeSingle();

  if (existingShift) {
    return { error: "כבר יש לך משמרת פעילה" };
  }

  if (branchId && !isValidUUID(branchId)) return { error: "מזהה סניף לא תקין" };
  const ownBranchIds = await loadOwnBranchIds(supabase, user.id);
  const branchProblem = noChoice ? null : clockInBranchProblem(ownBranchIds, branchId);
  if (branchProblem) return { error: branchProblem };
  const pick = pickClockInBranch(ownBranchIds, branchId);
  if (!pick.ok) return { error: "הסניף שנבחר אינו מהסניפים שלך" };

  const timestamp = resolveTimestamp(clientTimestamp);
  if ("error" in timestamp) return { error: timestamp.error };

  // Classify from the resolved timestamp, not from now(): a queued offline
  // clock-in replays later and must be classified by when it happened.
  const { error: insertError } = await supabase
    .from("trainer_shifts")
    .insert({
      trainer_id: user.id,
      trainer_name: profile.full_name || "מאמן",
      start_time: timestamp.value,
      shift_period: inferShiftPeriod(new Date(timestamp.value)),
      branch_id: pick.branchId,
    });

  if (insertError) {
    console.error("Clock in error:", insertError);
    return { error: "שגיאה בתחילת משמרת" };
  }

  revalidatePath("/admin");
  return { success: true };
}

export async function clockOutAction(
  clientTimestamp?: string
): Promise<ActionResult> {
  const result = await verifyAdminOrTrainer();
  if (result.error) return { error: result.error };
  const user = result.user!;

  const supabase = await createClient();

  const { data: activeShift, error: fetchError } = await supabase
    .from("trainer_shifts")
    .select("id, start_time")
    .eq("trainer_id", user.id)
    .is("end_time", null)
    .maybeSingle();

  if (fetchError || !activeShift) {
    return { error: "לא נמצאה משמרת פעילה" };
  }

  const timestamp = resolveTimestamp(clientTimestamp);
  if ("error" in timestamp) return { error: timestamp.error };

  const startTime = new Date(activeShift.start_time);
  const endTime = new Date(timestamp.value);
  const hoursDiff =
    (endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60);
  const flagForReview = hoursDiff > MAX_SHIFT_HOURS;

  const { error: updateError } = await supabase
    .from("trainer_shifts")
    .update({
      end_time: timestamp.value,
      flagged_for_review: flagForReview,
    })
    .eq("id", activeShift.id);

  if (updateError) {
    console.error("Clock out error:", updateError);
    return { error: "שגיאה בסיום משמרת" };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/shifts");
  return { success: true };
}

export async function checkAndAutoEndShiftAction(): Promise<{
  autoEnded: boolean;
  activeShift: { id: string; start_time: string } | null;
}> {
  const result = await verifyAdminOrTrainer();
  if (result.error) return { autoEnded: false, activeShift: null };
  const user = result.user!;

  const supabase = await createClient();

  const { data: activeShift } = await supabase
    .from("trainer_shifts")
    .select("id, start_time")
    .eq("trainer_id", user.id)
    .is("end_time", null)
    .maybeSingle();

  if (!activeShift) {
    return { autoEnded: false, activeShift: null };
  }

  const startTime = new Date(activeShift.start_time);
  const now = new Date();
  const hoursDiff =
    (now.getTime() - startTime.getTime()) / (1000 * 60 * 60);

  if (hoursDiff >= MAX_SHIFT_HOURS) {
    await supabase
      .from("trainer_shifts")
      .update({
        end_time: now.toISOString(),
        auto_ended: true,
        flagged_for_review: true,
      })
      .eq("id", activeShift.id);

    revalidatePath("/admin");
    return { autoEnded: true, activeShift: null };
  }

  return { autoEnded: false, activeShift };
}

export async function adminEndShiftAction(
  shiftId: string
): Promise<ActionResult> {
  if (!isValidUUID(shiftId)) return { error: "מזהה משמרת לא תקין" };

  const { error } = await verifyAdmin();
  if (error) return { error };

  const supabase = await createClient();

  // Verify shift exists and is active
  const { data: shift } = await supabase
    .from("trainer_shifts")
    .select("id, end_time")
    .eq("id", shiftId)
    .maybeSingle();

  if (!shift) return { error: "משמרת לא נמצאה" };
  if (shift.end_time) return { error: "המשמרת כבר הסתיימה" };

  const { error: updateError } = await supabase
    .from("trainer_shifts")
    .update({
      end_time: new Date().toISOString(),
      flagged_for_review: true,
    })
    .eq("id", shiftId);

  if (updateError) {
    console.error("Admin end shift error:", updateError);
    return { error: "שגיאה בסיום משמרת" };
  }

  revalidatePath("/admin/shifts");
  return { success: true };
}

export async function markShiftReviewedAction(
  shiftId: string
): Promise<ActionResult> {
  if (!isValidUUID(shiftId)) return { error: "מזהה משמרת לא תקין" };

  const { error } = await verifyAdmin();
  if (error) return { error };

  const supabase = await createClient();

  const { error: updateError } = await supabase
    .from("trainer_shifts")
    .update({ flagged_for_review: false })
    .eq("id", shiftId);

  if (updateError) return { error: "שגיאה בעדכון" };

  revalidatePath("/admin/shifts");
  return { success: true };
}

export async function deleteShiftAction(
  shiftId: string
): Promise<ActionResult> {
  if (!isValidUUID(shiftId)) return { error: "מזהה משמרת לא תקין" };

  const { error } = await verifyAdmin();
  if (error) return { error };

  const supabase = await createClient();

  const { error: deleteError } = await supabase
    .from("trainer_shifts")
    .delete()
    .eq("id", shiftId);

  if (deleteError) return { error: "שגיאה במחיקה" };

  revalidatePath("/admin/shifts");
  return { success: true };
}

export async function adminCreateShiftAction(data: {
  trainerId: string;
  startTime: string;
  endTime: string;
  shiftPeriod?: ShiftPeriod;
  branchId?: string | null;
}): Promise<ActionResult> {
  if (!isValidUUID(data.trainerId)) return { error: "מזהה מאמן לא תקין" };
  if (data.branchId && !isValidUUID(data.branchId)) return { error: "מזהה סניף לא תקין" };

  const { error } = await verifyAdmin();
  if (error) return { error };

  // Validate timestamps
  const start = new Date(data.startTime);
  const end = new Date(data.endTime);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    return { error: "תאריך או שעה לא תקינים" };
  }
  if (end <= start) {
    return { error: "שעת סיום חייבת להיות אחרי שעת התחלה" };
  }
  const durationHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
  if (durationHours > MAX_SHIFT_HOURS) {
    return { error: `משמרת לא יכולה להיות ארוכה יותר מ-${MAX_SHIFT_HOURS} שעות` };
  }

  const shiftPeriod = normalizeShiftPeriod(data.shiftPeriod);
  if (shiftPeriod === "morning") {
    if (!isMorningShiftAllowed(start)) return { error: MORNING_ON_FRIDAY_ERROR };
    if (!isWithinMorningWindow(start, end)) return { error: MORNING_WINDOW_ERROR };
  }

  const supabase = await createClient();

  // Look up trainer name and verify role
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", data.trainerId)
    .in("role", ["trainer", "admin"])
    .single();

  if (!profile) return { error: "מאמן לא נמצא" };

  // Check for overlapping shifts
  const { data: overlapping } = await supabase
    .from("trainer_shifts")
    .select("id")
    .eq("trainer_id", data.trainerId)
    .lt("start_time", data.endTime)
    .gt("end_time", data.startTime)
    .limit(1);

  if (overlapping && overlapping.length > 0) {
    return { error: "קיימת משמרת חופפת לזמנים אלו" };
  }

  const { error: insertError } = await supabase
    .from("trainer_shifts")
    .insert({
      trainer_id: data.trainerId,
      trainer_name: profile.full_name || "מאמן",
      start_time: data.startTime,
      end_time: data.endTime,
      shift_period: shiftPeriod,
      branch_id: data.branchId ?? null,
    });

  if (insertError) {
    console.error("Admin create shift error:", insertError);
    return { error: "שגיאה ביצירת משמרת" };
  }

  revalidatePath("/admin/shifts");
  return { success: true };
}

export async function adminEditShiftAction(data: {
  shiftId: string;
  startTime: string;
  endTime: string;
  shiftPeriod?: ShiftPeriod;
  branchId?: string | null;
}): Promise<ActionResult> {
  if (!isValidUUID(data.shiftId)) return { error: "מזהה משמרת לא תקין" };
  if (data.branchId && !isValidUUID(data.branchId)) return { error: "מזהה סניף לא תקין" };

  const { error } = await verifyAdmin();
  if (error) return { error };

  // Validate timestamps
  const start = new Date(data.startTime);
  const end = new Date(data.endTime);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    return { error: "תאריך או שעה לא תקינים" };
  }
  if (end <= start) {
    return { error: "שעת סיום חייבת להיות אחרי שעת התחלה" };
  }
  const durationHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
  if (durationHours > MAX_SHIFT_HOURS) {
    return { error: `משמרת לא יכולה להיות ארוכה יותר מ-${MAX_SHIFT_HOURS} שעות` };
  }

  const supabase = await createClient();

  // Verify shift exists
  const { data: existing } = await supabase
    .from("trainer_shifts")
    .select("id, trainer_id, shift_period")
    .eq("id", data.shiftId)
    .maybeSingle();

  if (!existing) return { error: "משמרת לא נמצאה" };

  // Falls back to the row's current period so callers that omit it (and rows
  // predating the column) keep their classification.
  const shiftPeriod = normalizeShiftPeriod(
    data.shiftPeriod ?? (existing.shift_period as ShiftPeriod | undefined)
  );
  if (shiftPeriod === "morning") {
    if (!isMorningShiftAllowed(start)) return { error: MORNING_ON_FRIDAY_ERROR };
    if (!isWithinMorningWindow(start, end)) return { error: MORNING_WINDOW_ERROR };
  }

  // Overlap check, mirroring adminCreateShiftAction. Two shifts per day make
  // editing a shift into a collision with the day's other shift a real risk.
  const { data: overlapping } = await supabase
    .from("trainer_shifts")
    .select("id")
    .eq("trainer_id", existing.trainer_id)
    .neq("id", data.shiftId)
    .lt("start_time", data.endTime)
    .gt("end_time", data.startTime)
    .limit(1);

  if (overlapping && overlapping.length > 0) {
    return { error: "קיימת משמרת חופפת לזמנים אלו" };
  }

  // other_purpose_minutes is intentionally NOT re-clamped here when the shift
  // duration changes. Read-time clamping in splitShiftMinutes keeps the
  // displayed training/other split correct. Re-clamping was rejected because
  // clamping to 0 would require also nulling the category to satisfy the paired
  // DB CHECK constraint, adding risk to a critical action for a display-safe
  // edge case.
  const { error: updateError } = await supabase
    .from("trainer_shifts")
    .update({
      start_time: data.startTime,
      end_time: data.endTime,
      shift_period: shiftPeriod,
      ...(data.branchId !== undefined && { branch_id: data.branchId }),
    })
    .eq("id", data.shiftId);

  if (updateError) {
    console.error("Admin edit shift error:", updateError);
    return { error: "שגיאה בעדכון משמרת" };
  }

  revalidatePath("/admin/shifts");
  return { success: true };
}

export async function setShiftOtherPurposeAction(input: {
  shiftId: string;
  minutes: number;
  category: string | null;
}): Promise<ActionResult> {
  if (!isValidUUID(input.shiftId)) return { error: "מזהה משמרת לא תקין" };

  const result = await verifyAdminOrTrainer();
  if (result.error) return { error: result.error };
  const user = result.user!;
  const isAdmin = result.profile!.role === "admin";

  const supabase = await createClient();

  const { data: shift } = await supabase
    .from("trainer_shifts")
    .select("id, trainer_id, start_time, end_time")
    .eq("id", input.shiftId)
    .maybeSingle();

  if (!shift) return { error: "משמרת לא נמצאה" };
  if (!isAdmin && shift.trainer_id !== user.id) {
    return { error: "אין הרשאה לערוך משמרת זו" };
  }
  if (!shift.end_time) {
    return { error: "לא ניתן לעדכן זמן למשמרת פעילה" };
  }

  const durationMinutes = Math.round(
    (new Date(shift.end_time).getTime() - new Date(shift.start_time).getTime()) /
      60000,
  );

  const validated = validateOtherPurpose(
    input.minutes,
    input.category,
    durationMinutes,
  );
  if (!validated.ok) return { error: validated.error };

  const { error: updateError } = await supabase
    .from("trainer_shifts")
    .update({
      other_purpose_minutes: validated.minutes,
      other_purpose_category: validated.category,
    })
    .eq("id", input.shiftId);

  if (updateError) {
    console.error("Set shift other purpose error:", updateError);
    return { error: "שגיאה בעדכון" };
  }

  revalidatePath("/admin/shifts");
  return { success: true };
}

// ---------------------------------------------------------------------------
// Failed shift sync management (admin only)
// ---------------------------------------------------------------------------

export interface FailedShiftSync {
  id: string;
  trainer_id: string;
  trainer_name: string;
  action_type: string;
  client_timestamp: string;
  failure_reason: string;
  resolved: boolean;
  created_at: string;
}

export async function getFailedShiftSyncsAction(): Promise<{
  data: FailedShiftSync[];
  error?: string;
}> {
  const { error } = await verifyAdmin();
  if (error) return { data: [], error };

  const supabase = await createClient();

  const { data, error: fetchError } = await typedFrom(supabase, "failed_shift_syncs")
    .select("*")
    .eq("resolved", false)
    .order("created_at", { ascending: false });

  if (fetchError) return { data: [], error: "שגיאה בטעינת נתונים" };
  return { data: (data as FailedShiftSync[]) || [] };
}

export async function resolveFailedSyncAction(
  syncId: string
): Promise<ActionResult> {
  if (!isValidUUID(syncId)) return { error: "מזהה לא תקין" };

  const { error } = await verifyAdmin();
  if (error) return { error };

  const supabase = await createClient();

  const { error: updateError } = await typedFrom(supabase, "failed_shift_syncs")
    .update({ resolved: true })
    .eq("id", syncId);

  if (updateError) return { error: "שגיאה בעדכון" };

  revalidatePath("/admin/shifts");
  return { success: true };
}
