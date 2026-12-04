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
import { signViewAsToken } from "../token";
import { VIEW_AS_COOKIE, VIEW_AS_TTL_SECONDS, pickerSearch } from "../rules";
import { PICKER_COLUMNS, VIEW_AS_STARTED, pickerRows, type PickerProfile } from "../queries";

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

  const expiresAt = Math.floor(Date.now() / 1000) + VIEW_AS_TTL_SECONDS;
  const cookieStore = await cookies();
  cookieStore.set(VIEW_AS_COOKIE, signViewAsToken(user!.id, traineeId, expiresAt, secret), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: VIEW_AS_TTL_SECONDS,
  });

  const { error: logError } = await createAdminClient().from("activity_logs").insert({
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
/** Read more than the page shows: scope and branch are filtered after the read. */
const SEARCH_READ = 120;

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

  const db = createAdminClient();
  const base = db
    .from("profiles")
    .select(PICKER_COLUMNS)
    .eq("role", "trainee")
    .is("deleted_at", null);
  const { data, error: readError } = await (term.kind === "phone"
    ? base.ilike("phone", `%${term.digits}%`)
    : base.ilike("full_name", `%${term.text}%`)
  )
    .order("full_name")
    .limit(SEARCH_READ);
  if (readError) {
    console.error("[view-as] search failed:", readError.message);
    return { error: "החיפוש נכשל" };
  }

  const rows = await pickerRows(db, (data ?? []) as PickerProfile[], scope.data.scope, branchId, SEARCH_LIMIT);
  return { rows };
}
