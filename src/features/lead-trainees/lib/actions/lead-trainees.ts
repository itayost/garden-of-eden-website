"use server";

import { revalidatePath } from "next/cache";
import { getBranchScopeAction, verifyAdminOrTrainer } from "@/lib/actions/shared";
import { assertTraineeInScope } from "@/lib/actions/shared/assert-trainee";
import { createAdminClient } from "@/lib/supabase/admin";
import { typedFrom } from "@/lib/supabase/helpers";
import { isValidUUID } from "@/lib/validations/common";
import { loadLeadTrainees, searchTrainees, type LeadTrainees } from "../queries";
import { nameSearchTerm, type TraineeChoice } from "../rules";

type ReadResult<T> = { success: true; data: T } | { error: string };
type WriteResult = { success: true } | { error: string };

const BAD_ID = "מזהה לא תקין";

/** The trainees linked to a lead, and whom to offer while there is none. */
export async function getLeadTraineesAction(leadId: string): Promise<ReadResult<LeadTrainees>> {
  if (!isValidUUID(leadId)) return { error: BAD_ID };
  // Runs verifyAdminOrTrainer.
  const scope = await getBranchScopeAction();
  if ("error" in scope) return { error: scope.error };
  try {
    const data = await loadLeadTrainees(createAdminClient(), leadId, scope.data.scope);
    return data ? { success: true, data } : { error: "ליד לא נמצא" };
  } catch (error) {
    console.error("getLeadTraineesAction error:", error);
    return { error: "שגיאה בטעינת המתאמן המקושר" };
  }
}

/** Trainees of the caller's branches by name, to link by hand. */
export async function searchLeadTraineesAction(typed: string): Promise<ReadResult<TraineeChoice[]>> {
  const scope = await getBranchScopeAction();
  if ("error" in scope) return { error: scope.error };
  const term = typeof typed === "string" ? nameSearchTerm(typed) : null;
  if (!term) return { success: true, data: [] };
  try {
    return { success: true, data: await searchTrainees(createAdminClient(), term, scope.data.scope) };
  } catch (error) {
    console.error("searchLeadTraineesAction error:", error);
    return { error: "שגיאה בחיפוש מתאמנים" };
  }
}

/** Links by hand. The phone match never drops this link. */
export async function linkLeadTraineeAction(leadId: string, profileId: string): Promise<WriteResult> {
  const caller = await verifyLinkCaller(leadId, profileId);
  if ("error" in caller) return caller;

  const db = createAdminClient();
  const { data: trainee, error: readError } = await db
    .from("profiles")
    .select("id")
    .eq("id", profileId)
    .eq("role", "trainee")
    .is("deleted_at", null)
    .maybeSingle();
  if (readError) {
    console.error("linkLeadTraineeAction read error:", readError);
    return { error: "שגיאה בקישור המתאמן" };
  }
  if (!trainee) return { error: "המתאמן לא נמצא" };

  const { error } = await typedFrom(db, "lead_trainees").upsert(
    {
      lead_id: leadId,
      profile_id: profileId,
      linked_by: "staff",
      linked_by_id: caller.userId,
      created_at: new Date().toISOString(),
      removed_at: null,
      removed_by: null,
    },
    { onConflict: "lead_id,profile_id" },
  );
  if (error) {
    console.error("linkLeadTraineeAction error:", error);
    // 23503: the lead was deleted meanwhile.
    return { error: error.code === "23503" ? "ליד לא נמצא" : "שגיאה בקישור המתאמן" };
  }
  revalidatePath("/admin/leads");
  return { success: true };
}

/** Unlinks by hand. The row stays, so the phone match does not link them again. */
export async function unlinkLeadTraineeAction(leadId: string, profileId: string): Promise<WriteResult> {
  const caller = await verifyLinkCaller(leadId, profileId);
  if ("error" in caller) return caller;

  const { error } = await typedFrom(createAdminClient(), "lead_trainees")
    .update({ removed_at: new Date().toISOString(), removed_by: caller.userId })
    .eq("lead_id", leadId)
    .eq("profile_id", profileId)
    .is("removed_at", null);
  if (error) {
    console.error("unlinkLeadTraineeAction error:", error);
    return { error: "שגיאה בניתוק המתאמן" };
  }
  revalidatePath("/admin/leads");
  return { success: true };
}

/** Staff, two real ids, and a trainee of the caller's branches. */
async function verifyLinkCaller(leadId: string, profileId: string): Promise<{ userId: string } | { error: string }> {
  const { error: authError, user } = await verifyAdminOrTrainer();
  if (authError) return { error: authError };
  if (!isValidUUID(leadId) || !isValidUUID(profileId)) return { error: BAD_ID };
  const scopeError = await assertTraineeInScope(profileId);
  return scopeError ? { error: scopeError } : { userId: user!.id };
}
