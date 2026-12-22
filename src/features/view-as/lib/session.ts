import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { isAccountBlocked } from "@/lib/auth/account-block";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSignedInUser } from "@/lib/supabase/current-user";
import { isTraineeInScope, loadBranchIdsByProfile } from "@/features/branches/lib/memberships";
import { resolveBranchScope } from "@/lib/branches/branch-scope";
import { planTokenSecret } from "@/lib/plans/token-secret";
import type { Profile } from "@/types/database";
import { VIEW_AS_COOKIE, viewAsRefusal } from "./rules";
import { isViewAsRequest } from "./request";
import { verifyViewAsToken } from "./token";

export interface ViewAs {
  staffId: string;
  staffName: string;
  trainee: Profile;
  expiresAt: number;
}

function nowUnix(): number {
  return Math.floor(Date.now() / 1000);
}

/**
 * Whether the signed-in staff member may view this profile as a player: a
 * live staff member, the profile a live Trainee, and (for a trainer) the
 * Trainee in their branches. Reads the session itself (getSignedInUser()), so
 * it answers the same inside a view, where getCurrentUser() is null.
 */
export async function checkViewAsTarget(
  traineeId: string,
): Promise<{ error: string } | { trainee: Profile; staff: Profile }> {
  const user = await getSignedInUser();
  if (!user) return { error: "רק צוות יכול לצפות כשחקן" };

  const db = createAdminClient();
  const [{ data: staff, error: staffError }, { data: trainee, error }] = await Promise.all([
    db.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    db.from("profiles").select("*").eq("id", traineeId).maybeSingle(),
  ]);
  if (staffError || error) {
    console.error("[view-as] profile read failed:", (staffError ?? error)?.message);
    return { error: "שגיאה בטעינת השחקן" };
  }
  if (!staff || isAccountBlocked(staff)) return { error: "רק צוות יכול לצפות כשחקן" };

  let inScope = staff.role === "admin";
  if (!inScope && trainee && staff.role === "trainer") {
    const own = await loadBranchIdsByProfile(db, [staff.id]);
    inScope = await isTraineeInScope(db, resolveBranchScope(staff.role, own.get(staff.id) ?? []), trainee.id);
  }

  const refusal = viewAsRefusal({
    actorRole: staff.role,
    target: trainee ? { role: trainee.role, deleted: trainee.deleted_at !== null } : null,
    inScope,
  });
  if (refusal || !trainee) return { error: refusal ?? "השחקן לא נמצא" };
  return { trainee, staff };
}

/**
 * The open view, for a trainee-area request only, checked in full on every
 * request: the middleware's header (it strips any the browser sent), the
 * cookie's signature and expiry, the signed-in user being the staff member it
 * was issued to, and the staff member still allowed to see this Trainee. Any
 * failure is no view, and the trainee layout then sends staff back to /admin.
 */
export const getViewAs = cache(async (): Promise<ViewAs | null> => {
  if (!(await isViewAsRequest())) return null;

  const token = (await cookies()).get(VIEW_AS_COOKIE)?.value;
  let secret: string;
  try {
    secret = planTokenSecret();
  } catch (error) {
    console.error("[view-as] no token secret:", error);
    return null;
  }
  const claim = verifyViewAsToken(token, nowUnix(), secret);
  if (!claim) return null;

  const user = await getSignedInUser();
  if (!user || user.id !== claim.staffId) return null;

  const checked = await checkViewAsTarget(claim.traineeId);
  if ("error" in checked) return null;

  return {
    staffId: user.id,
    staffName: checked.staff.full_name || "צוות",
    trainee: checked.trainee,
    expiresAt: claim.expiresAt,
  };
});
