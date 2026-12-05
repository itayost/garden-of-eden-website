import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentProfile, getCurrentUser } from "@/lib/supabase/current-user";
import type { Database, Profile } from "@/types/database";
import { getViewAs, type ViewAs } from "./session";
import { isViewAsRequest } from "./request";

/**
 * Whose trainee area this request renders, and how to read it.
 *
 * Normally the signed-in Trainee, read through their own RLS client. While a
 * staff member views as a player, the viewed Trainee, read with the service
 * role: the staff member's JWT cannot stand in for the Trainee's under RLS.
 * Because the service role filters nothing, every query a trainee-area loader
 * makes through `db` must name `userId` itself; none may lean on RLS to pick
 * the caller's rows.
 *
 * Only for reads that render the trainee area. Writes keep getCurrentUser():
 * the middleware refuses every write while a view is open, and a write must
 * never act on a Trainee for the staff member.
 */
export interface Subject {
  userId: string;
  profile: Profile | null;
  db: SupabaseClient<Database>;
  viewAs: ViewAs | null;
}

export const getSubject = cache(async (): Promise<Subject | null> => {
  const viewAs = await getViewAs();
  if (viewAs) {
    return { userId: viewAs.trainee.id, profile: viewAs.trainee, db: createAdminClient(), viewAs };
  }
  const user = await getCurrentUser();
  if (!user) return null;
  const [profile, db] = await Promise.all([getCurrentProfile(), createClient()]);
  return { userId: user.id, profile, db: db as unknown as SupabaseClient<Database>, viewAs: null };
});

/**
 * Where a trainee-area request with no subject goes. A view the middleware
 * routed but the server refused (the Trainee left the staff member's
 * branches, was deleted, the staff member's role changed) leaves the view:
 * the request has no signed-in user, so the login page would loop.
 */
export async function redirectWithoutSubject(returnTo: string): Promise<never> {
  if (await isViewAsRequest()) redirect(VIEW_AS_LEAVE_PATH);
  redirect(`/auth/login?redirect=${returnTo}`);
}

/** Clears the view cookie and returns to the picker (GET on the exit route). */
export const VIEW_AS_LEAVE_PATH = "/api/view-as/exit";

/** The subject of a trainee page, or a redirect to the login with this page to return to. */
export async function requireSubject(returnTo: string): Promise<Subject> {
  const subject = await getSubject();
  if (!subject) return redirectWithoutSubject(returnTo);
  return subject;
}

/**
 * The client a trainee-area read of shared rows (a catalog: courses, the
 * book, videos) goes through: the caller's own, or the service role in a view
 * as player, where the caller's client has no session. Rows that belong to a
 * Trainee are read through getSubject() with their userId.
 */
export async function readClient(): Promise<SupabaseClient<Database>> {
  const subject = await getSubject();
  if (subject) return subject.db;
  return (await createClient()) as unknown as SupabaseClient<Database>;
}
