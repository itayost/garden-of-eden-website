import "server-only";

import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { typedFrom } from "@/lib/supabase/helpers";
import { isInPerson, trackOf, type Track } from "@/lib/branches/track";

interface MembershipWithBranch {
  branch_id: string;
  branches: { is_online: boolean | null; is_active: boolean } | null;
}

export interface ActiveBranch {
  readonly id: string;
  readonly isOnline: boolean;
}

/**
 * One user's active branches with their online flag, once per request, or
 * null on a failed read (logged). Reads with the service role:
 * profile_branches is readable only by its owner, and staff (or a staff
 * member viewing as the trainee) need the trainee's branches. Only active
 * branches count, so switching the online branch off returns its trainees to
 * the app as before.
 */
export const activeBranchesOf = cache(async (userId: string): Promise<ActiveBranch[] | null> => {
  const { data, error } = (await typedFrom(createAdminClient(), "profile_branches")
    .select("branch_id, branches(is_online, is_active)")
    .eq("profile_id", userId)) as {
    data: MembershipWithBranch[] | null;
    error: { message: string } | null;
  };
  if (error) {
    console.error("activeBranchesOf read failed:", error.message);
    return null;
  }
  return (data ?? []).flatMap((row) =>
    row.branches?.is_active ? [{ id: row.branch_id, isOnline: row.branches.is_online === true }] : [],
  );
});

/**
 * One trainee's track, once per request. A failed read answers "none", which
 * hides nothing: a broken read must never take screens away from a paying
 * in-person trainee.
 */
export const trackForUser = cache(async (userId: string): Promise<Track> => {
  const branches = await activeBranchesOf(userId);
  return branches === null ? "none" : trackOf(branches);
});

/**
 * The track of whoever a dashboard screen is about: a trainee's own track,
 * "none" for staff, so a coach of the online branch keeps every screen.
 */
export async function trackForRole(
  userId: string,
  role: string | null | undefined,
): Promise<Track> {
  return role === "trainee" ? trackForUser(userId) : "none";
}

/** True when the trainee trains online only and an in-person screen should not open. */
export async function isOnlineOnly(
  userId: string,
  role: string | null | undefined,
): Promise<boolean> {
  return !isInPerson(await trackForRole(userId, role));
}
