import "server-only";

import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { typedFrom } from "@/lib/supabase/helpers";
import { isInPerson, trackOf, type Track } from "@/lib/branches/track";

interface MembershipWithBranch {
  branches: { is_online: boolean | null; is_active: boolean } | null;
}

/**
 * One trainee's track, once per request. Reads with the service role:
 * profile_branches is readable only by its owner, and a staff member viewing
 * as the trainee needs the trainee's branches. Only active branches count, so
 * switching the online branch off returns its trainees to the app as before.
 *
 * A failed read is logged and answers "none", which hides nothing: a broken
 * read must never take screens away from a paying in-person trainee.
 */
export const trackForUser = cache(async (userId: string): Promise<Track> => {
  const { data, error } = (await typedFrom(createAdminClient(), "profile_branches")
    .select("branches(is_online, is_active)")
    .eq("profile_id", userId)) as {
    data: MembershipWithBranch[] | null;
    error: { message: string } | null;
  };
  if (error) {
    console.error("trackForUser read failed:", error.message);
    return "none";
  }
  const active = (data ?? []).flatMap((row) =>
    row.branches?.is_active ? [{ isOnline: row.branches.is_online === true }] : [],
  );
  return trackOf(active);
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
