import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentProfile, getCurrentUser } from "@/lib/supabase/current-user";
import { planTokenSecret } from "@/lib/plans/token-secret";
import { VIEW_AS_COOKIE } from "@/features/view-as/lib/rules";
import { verifyViewAsToken } from "@/features/view-as/lib/token";
import { VIEW_AS_ENDED } from "@/features/view-as/lib/queries";

/**
 * Leaves a view as player: the one write the middleware lets through from the
 * trainee area. A plain form post, so it works before the page's script loads.
 * Clears the cookie whatever it holds, logs the end when the cookie is this
 * staff member's own, and returns to the Trainee's admin page (or the picker,
 * for "החלפת שחקן").
 */
export async function POST(request: NextRequest) {
  const token = request.cookies.get(VIEW_AS_COOKIE)?.value;
  const form = await request.formData().catch(() => null);
  const then = form?.get("then");

  let traineeId: string | null = null;
  try {
    const claim = verifyViewAsToken(token, Math.floor(Date.now() / 1000), planTokenSecret());
    const user = await getCurrentUser();
    if (claim && user && claim.staffId === user.id) {
      traineeId = claim.traineeId;
      const profile = await getCurrentProfile();
      const { error } = await createAdminClient().from("activity_logs").insert({
        user_id: claim.traineeId,
        action: VIEW_AS_ENDED,
        actor_id: user.id,
        actor_name: profile?.full_name || "צוות",
      });
      if (error) console.error("[view-as] end log failed:", error.message);
    }
  } catch (error) {
    console.error("[view-as] exit failed:", error);
  }

  const target = then === "pick" ? "/admin/view-as" : traineeId ? `/admin/users/${traineeId}` : "/admin";
  const response = NextResponse.redirect(new URL(target, request.nextUrl.origin), 303);
  response.cookies.delete(VIEW_AS_COOKIE);
  return response;
}

/**
 * Leaves a view the server no longer honors (getViewAs() refused it, see
 * redirectWithoutSubject()): clears the cookie and opens the picker. Nothing
 * is logged, since the claim may not be this staff member's to end.
 */
export async function GET(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/admin/view-as", request.nextUrl.origin), 303);
  response.cookies.delete(VIEW_AS_COOKIE);
  return response;
}
