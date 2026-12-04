"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyAdminOrTrainer } from "@/lib/actions/shared/verify-admin";
import { getBranchScopeAction } from "@/lib/actions/shared/branch-scope";
import { createAdminClient } from "@/lib/supabase/admin";
import { isValidUUID } from "@/lib/validations/common";
import { planTokenSecret } from "@/lib/plans/token-secret";
import type { PickerRow } from "../../types";
import { checkViewAsTarget } from "../session";
import { signViewAsToken, verifyViewAsToken } from "../token";
import { VIEW_AS_COOKIE, VIEW_AS_TTL_SECONDS, pickerSearch, searchBranchIds } from "../rules";
import { PICKER_COLUMNS, VIEW_AS_ENDED, VIEW_AS_STARTED, pickerRows, type PickerProfile } from "../queries";

/**
 * Opens a view of the trainee area as this Trainee and sends the staff member
 * there. Logged on the Trainee's activity log with who opened it.
 */
export async function startViewAsAction(traineeId: string): Promise<{ error: string }> {
  const { error, user } = await verifyAdminOrTrainer();
  if (error) return { error };
  if (!isValidUUID(traineeId)) return { error: "שחקן לא תקין" };

  const checked = await checkViewAsTarget(traineeId);
  if ("error" in checked) return { error: checked.error };

  let secret: string;
  try {
    secret = planTokenSecret();
  } catch (secretError) {
    console.error("[view-as] no token secret:", secretError);
    return { error: "הצפייה לא זמינה כרגע" };
  }

  const now = Math.floor(Date.now() / 1000);
  const expiresAt = now + VIEW_AS_TTL_SECONDS;
  const cookieStore = await cookies();
  const db = createAdminClient();

  // A view still open (another tab, a switch) ends here, so each start in the
  // log has its end.
  const previous = verifyViewAsToken(cookieStore.get(VIEW_AS_COOKIE)?.value, now, secret);
  if (previous && previous.staffId === user!.id) {
    const { error: endError } = await db.from("activity_logs").insert({
      user_id: previous.traineeId,
      action: VIEW_AS_ENDED,
      actor_id: user!.id,
      actor_name: checked.staff.full_name || "צוות",
    });
    if (endError) console.error("[view-as] end log failed:", endError.message);
  }
  cookieStore.set(VIEW_AS_COOKIE, signViewAsToken(user!.id, traineeId, expiresAt, secret), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: VIEW_AS_TTL_SECONDS,
  });

  const { error: logError } = await db.from("activity_logs").insert({
    user_id: traineeId,
    action: VIEW_AS_STARTED,
    actor_id: user!.id,
    actor_name: checked.staff.full_name || "צוות",
    metadata: { expires_at: new Date(expiresAt * 1000).toISOString() },
  });
  if (logError) {
    // The audit row is the point of letting staff in: no row, no view.
    console.error("[view-as] start log failed:", logError.message);
    cookieStore.delete(VIEW_AS_COOKIE);
    return { error: "לא ניתן לפתוח צפייה כרגע, נסו שוב" };
  }

  redirect("/dashboard");
}

const SEARCH_LIMIT = 20;

/** Trainees matching a name or phone, in the caller's branches. */
export async function searchViewAsTraineesAction(input: {
  query: string;
  branchId: string | null;
}): Promise<{ rows: PickerRow[] } | { error: string }> {
  const { error } = await verifyAdminOrTrainer();
  if (error) return { error };

  const term = pickerSearch(typeof input.query === "string" ? input.query : "");
  if (term.kind === "none") return { rows: [] };
  const branchId = input.branchId && isValidUUID(input.branchId) ? input.branchId : null;

  const scope = await getBranchScopeAction();
  if ("error" in scope) return { error: scope.error };

  const branchIds = searchBranchIds(scope.data.scope, branchId);
  if (branchIds !== null && branchIds.length === 0) return { rows: [] };

  // The branch filter runs in the query, so a trainer's own Trainees are never
  // crowded out by look-alike names in other branches. pickerRows() checks the
  // scope again on what comes back.
  const db = createAdminClient();
  const columns = branchIds === null ? PICKER_COLUMNS : `${PICKER_COLUMNS}, profile_branches!inner(branch_id)`;
  let query = db.from("profiles").select(columns).eq("role", "trainee").is("deleted_at", null);
  if (branchIds !== null) query = query.in("profile_branches.branch_id", branchIds);
  query = term.kind === "phone" ? query.ilike("phone", `%${term.digits}%`) : query.ilike("full_name", `%${term.text}%`);
  const { data, error: readError } = await query.order("full_name").limit(SEARCH_LIMIT * 2);
  if (readError) {
    console.error("[view-as] search failed:", readError.message);
    return { error: "החיפוש נכשל" };
  }

  const rows = await pickerRows(db, (data ?? []) as unknown as PickerProfile[], scope.data.scope, branchId, SEARCH_LIMIT);
  return { rows };
}
