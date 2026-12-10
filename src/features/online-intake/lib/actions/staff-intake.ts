"use server";

import { revalidatePath } from "next/cache";
import { getBranchScopeAction, verifyAdminOrTrainer } from "@/lib/actions/shared";
import { assertTraineeInScope } from "@/lib/actions/shared/assert-trainee";
import { createAdminClient } from "@/lib/supabase/admin";
import { typedFrom } from "@/lib/supabase/helpers";
import { isValidUUID } from "@/lib/validations/common";
import { readIntake, type IntakeRow } from "../queries";
import { activeBranchesOf } from "@/features/branches/lib/track";
import { CLEARANCE_NOTE_MAX, intakeStatus, mayMarkClearance } from "../status";

type ActionResult = { success: true } | { error: string };

const CHANGED = "השאלון השתנה, רעננו את הדף";

type StaffCheck = { error: string } | { user: { id: string }; role: string; actorName: string };

/** Who may read and mark a trainee's intake: staff whose branches hold the trainee. */
async function staffForTrainee(traineeId: string): Promise<StaffCheck> {
  const auth = await verifyAdminOrTrainer();
  if (auth.error || !auth.user) return { error: auth.error ?? "לא מחובר" };
  if (!isValidUUID(traineeId)) return { error: "מזהה מתאמן לא תקין" };
  const scopeError = await assertTraineeInScope(traineeId);
  if (scopeError) return { error: scopeError };
  return { user: auth.user, role: auth.profile?.role ?? "trainer", actorName: auth.profile?.full_name || "צוות" };
}

/** Whether this staff member may record the clearance: mayMarkClearance() over both sides' branches. A failed read refuses. */
async function mayClear(staff: Exclude<StaffCheck, { error: string }>, traineeId: string): Promise<boolean> {
  const [scope, branches] = await Promise.all([getBranchScopeAction(), activeBranchesOf(traineeId)]);
  if ("error" in scope || branches === null) return false;
  const online = branches.filter((b) => b.isOnline).map((b) => b.id);
  return mayMarkClearance(staff.role, scope.data.memberBranchIds, online);
}

export interface StaffIntakeView {
  intake: IntakeRow;
  clearedByName: string | null;
  readByName: string | null;
  /** Whether this viewer may record the doctor's clearance. */
  mayClear: boolean;
}

/** The intake for the trainee page, or null (none sent, out of scope, or a failed read). */
export async function getIntakeForStaffAction(traineeId: string): Promise<StaffIntakeView | null> {
  const staff = await staffForTrainee(traineeId);
  if ("error" in staff) return null;
  const db = createAdminClient();
  try {
    const intake = await readIntake(db, traineeId);
    if (!intake) return null;
    const ids = [intake.doctor_cleared_by, intake.read_by].filter((id): id is string => id !== null);
    const waiting = intakeStatus(intake) === "waiting_doctor";
    const [{ data: people }, clear] = await Promise.all([
      ids.length
        ? db.from("profiles").select("id, full_name").in("id", ids)
        : Promise.resolve({ data: [] as { id: string; full_name: string | null }[] }),
      waiting ? mayClear(staff, traineeId) : Promise.resolve(false),
    ]);
    const nameOf = (id: string | null) => (id ? (people?.find((p) => p.id === id)?.full_name ?? "צוות") : null);
    return {
      intake,
      clearedByName: nameOf(intake.doctor_cleared_by),
      readByName: nameOf(intake.read_by),
      mayClear: clear,
    };
  } catch (error) {
    console.error("getIntakeForStaffAction failed:", error);
    return null;
  }
}

/**
 * A staff member records that the doctor's clearance arrived (owner,
 * 2026-12-10: admins and online coaches, mayMarkClearance()). Nothing is
 * uploaded; the note says what was seen. The mark is one-way, so one
 * conditional update on "not cleared yet" keeps two coaches from overwriting
 * each other (a read mark in between refuses nothing), and an activity record.
 */
export async function markDoctorClearanceAction(input: { traineeId: string; note: string }): Promise<ActionResult> {
  const staff = await staffForTrainee(input.traineeId);
  if ("error" in staff) return { error: staff.error };
  if (!(await mayClear(staff, input.traineeId))) return { error: "רק מנהל או מאמן אונליין מסמנים אישור רופא" };
  const note = input.note.trim();
  if (note.length > CLEARANCE_NOTE_MAX) return { error: "ההערה ארוכה מדי" };

  const db = createAdminClient();
  const clearedAt = new Date().toISOString();
  const { data, error } = (await typedFrom(db, "online_intakes")
    .update({ doctor_cleared_at: clearedAt, doctor_cleared_by: staff.user.id, doctor_clearance_note: note || null })
    .eq("trainee_id", input.traineeId)
    .is("doctor_cleared_at", null)
    .select("id")) as { data: { id: string }[] | null; error: { message: string } | null };
  if (error) {
    console.error("markDoctorClearanceAction failed:", error.message);
    return { error: "שמירה נכשלה" };
  }
  if (!data || data.length === 0) return { error: CHANGED };

  const { error: logError } = await db.from("activity_logs").insert({
    user_id: input.traineeId,
    action: "online_intake_doctor_cleared",
    actor_id: staff.user.id,
    actor_name: staff.actorName,
    changes: [{ field: "doctor_cleared_at", old_value: null, new_value: clearedAt }],
  });
  if (logError) console.error("markDoctorClearanceAction activity log failed:", logError.message);

  revalidatePath(`/admin/users/${input.traineeId}`);
  return { success: true };
}

/** A staff member records reading the intake; the first reader is kept. */
export async function markIntakeReadAction(traineeId: string): Promise<ActionResult> {
  const staff = await staffForTrainee(traineeId);
  if ("error" in staff) return { error: staff.error };
  const { error } = await typedFrom(createAdminClient(), "online_intakes")
    .update({ read_at: new Date().toISOString(), read_by: staff.user.id })
    .eq("trainee_id", traineeId)
    .is("read_at", null);
  if (error) {
    console.error("markIntakeReadAction failed:", error.message);
    return { error: "שמירה נכשלה" };
  }
  revalidatePath(`/admin/users/${traineeId}`);
  return { success: true };
}
