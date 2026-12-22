import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  COURSE_ONLY_HOME,
  isPathAllowedForTier,
  resolveAccessTier,
  type AccessOverride,
} from "@/lib/access/course-access";
import { BLOCKED_LOGIN_URL, isAccountBlocked, isSessionCookie } from "@/lib/auth/account-block";
import {
  VIEW_AS_BLOCKED_HEADER,
  VIEW_AS_COOKIE,
  VIEW_AS_HEADER,
  blocksInViewAs,
  isTraineeAreaPath,
  peekViewAs,
} from "@/features/view-as/lib/rules";

export async function updateSession(request: NextRequest) {
  // Only this middleware may say a request is a view-as render; never trust
  // the header from the browser.
  request.headers.delete(VIEW_AS_HEADER);

  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Refresh the session and verify the access token. getClaims() checks the
  // JWT signature against the project's cached signing keys instead of asking
  // Supabase Auth on every request (it falls back to getUser() for a project
  // still on a shared-secret key). Pages and actions still verify the user
  // with Supabase Auth through getCurrentUser().
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub ?? null;
  const user = userId ? { id: userId } : null;

  // View as player (src/features/view-as). The cookie is only routed on here:
  // its signature, and whether this staff member may still see the Trainee,
  // are checked on the server for every trainee-area render (getViewAs()).
  const viewAsToken = request.cookies.get(VIEW_AS_COOKIE)?.value;
  const viewAsClaim = user ? peekViewAs(viewAsToken, Math.floor(Date.now() / 1000)) : null;
  const viewing = viewAsClaim !== null && viewAsClaim.staffId === user?.id;
  if (viewAsToken && !viewing) {
    supabaseResponse.cookies.delete(VIEW_AS_COOKIE);
  }
  if (
    viewing &&
    blocksInViewAs({
      method: request.method,
      pathname: request.nextUrl.pathname,
      referer: request.headers.get("referer"),
      serverAction: request.headers.has("next-action"),
    })
  ) {
    return new NextResponse("במצב צפייה לא שומרים שינויים", {
      status: 403,
      headers: { [VIEW_AS_BLOCKED_HEADER]: "1", "content-type": "text/plain; charset=utf-8" },
    });
  }

  // Protected routes
  const protectedPaths = ["/dashboard", "/admin"];
  const isProtectedPath = protectedPaths.some((path) =>
    request.nextUrl.pathname.startsWith(path)
  );

  if (isProtectedPath && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/login";
    url.searchParams.set("redirect", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }

  // Fetch profile once for all protected-path checks
  let profile: {
    profile_completed: boolean;
    role: string;
    is_active: boolean;
    deleted_at: string | null;
    arbox_paid_training: boolean;
    arbox_bought_course: boolean;
    access_override: AccessOverride;
  } | null = null;

  if (user && isProtectedPath) {
    const { data, error } = await supabase
      .from("profiles")
      .select(
        "profile_completed, role, is_active, deleted_at, arbox_paid_training, arbox_bought_course, access_override"
      )
      .eq("id", user.id)
      .maybeSingle();

    if (error) {
      // A failed read is not the same as "this user has no profile". Treating it
      // as one would bounce every admin and trainer out of /admin, skip the
      // onboarding gate, and misclassify access -- so let the request through
      // untouched and let the page-level checks deal with it.
      console.error("[middleware] profile lookup failed:", error.message);
      return supabaseResponse;
    }
    profile = data;

    // A deleted user, or staff whose account was switched off: end the session
    // on every device and say so on the login page. RLS hides a deleted user's
    // own row, so no row (with no error) is a deleted user: every live account
    // has one, made by the on_auth_user_created trigger.
    if (!profile || isAccountBlocked(profile)) {
      await supabase.auth.signOut();
      const blocked = NextResponse.redirect(new URL(BLOCKED_LOGIN_URL, request.nextUrl.origin));
      const session = request.cookies.getAll().map((cookie) => cookie.name).filter(isSessionCookie);
      for (const name of [...session, VIEW_AS_COOKIE]) blocked.cookies.delete(name);
      return blocked;
    }
  }

  // Profile completion check for dashboard routes
  if (user && request.nextUrl.pathname.startsWith("/dashboard")) {
    // Admin/trainer users should use the admin area (skip onboarding), unless
    // they are viewing as a player: then the trainee area renders the Trainee.
    if (profile?.role === "admin" || profile?.role === "trainer") {
      if (viewing && isTraineeAreaPath(request.nextUrl.pathname)) {
        request.headers.set(VIEW_AS_HEADER, "1");
        const forwarded = NextResponse.next({ request });
        supabaseResponse.cookies.getAll().forEach((cookie) => forwarded.cookies.set(cookie));
        return forwarded;
      }
      const url = request.nextUrl.clone();
      url.pathname = "/admin";
      return NextResponse.redirect(url);
    }

    // Redirect trainees to onboarding if profile is not complete
    if (profile && !profile.profile_completed) {
      const url = request.nextUrl.clone();
      url.pathname = "/onboarding/profile";
      return NextResponse.redirect(url);
    }

    // Someone who bought only the digital course sees only the digital course.
    // Checked here rather than per-page so a new trainee route is restricted by
    // default instead of leaking until someone remembers to gate it.
    //
    // This gates *navigation*, not data. Server actions, /api routes and direct
    // PostgREST calls with the user's own JWT are unaffected, and no RLS policy
    // filters by tier -- a course-only trainee could still read their own rows
    // in members-only tables. In practice those rows do not exist, because they
    // have never trained here. Tier-aware RLS is the fix if that ever changes.
    if (profile) {
      const tier = resolveAccessTier({
        arboxPaidTraining: profile.arbox_paid_training,
        arboxBoughtCourse: profile.arbox_bought_course,
        accessOverride: profile.access_override,
      });

      if (!isPathAllowedForTier(tier, request.nextUrl.pathname)) {
        const url = request.nextUrl.clone();
        url.pathname = COURSE_ONLY_HOME;
        url.search = "";
        return NextResponse.redirect(url);
      }
    }
  }

  // Admin-only routes
  if (request.nextUrl.pathname.startsWith("/admin")) {
    if (profile?.role !== "admin" && profile?.role !== "trainer") {
      const url = request.nextUrl.clone();
      url.pathname = "/dashboard";
      return NextResponse.redirect(url);
    }
  }

  return supabaseResponse;
}
