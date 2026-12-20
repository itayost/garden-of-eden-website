import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DashboardBottomNav } from "@/components/dashboard/DashboardBottomNav";
import { TraineeNavProvider } from "@/components/dashboard/trainee-nav-context";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { DASHBOARD_PAGE_TITLES } from "@/lib/navigation/dashboard-nav";
import { canBookForUser } from "@/features/booking/lib/can-book";
import { trackForRole } from "@/features/branches/lib/track";
import { isInPerson } from "@/lib/branches/track";
import { AppTopBar } from "@/components/layout/AppTopBar";
import { MotionProvider } from "@/components/MotionProvider";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { OnboardingTourProvider } from "@/features/onboarding-tour";
import { SurveyPromptLoader } from "@/features/surveys/components/trainee/SurveyPromptLoader";
import { firstNameOf } from "@/lib/utils/profile";
import type { Profile } from "@/types/database";
import {
  resolveAccessTier,
  type AccessOverride,
} from "@/lib/access/course-access";
import { getSignedInUser } from "@/lib/supabase/current-user";
import { getSubject, redirectWithoutSubject } from "@/features/view-as/lib/subject";
import { ViewAsShell } from "@/features/view-as/components/ViewAsShell";
import { DashboardArrival } from "@/features/auth-flow/components/DashboardArrival";
import { ARRIVAL_COOKIE } from "@/features/auth-flow/lib/flow";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // The session's own user, even in a view as player (where the request has
  // no signed-in user), for the menus; everything shown is the subject's.
  const [user, subject] = await Promise.all([getSignedInUser(), getSubject()]);

  if (!user) {
    redirect("/auth/login?redirect=/dashboard");
  }
  if (!subject) {
    return redirectWithoutSubject("/dashboard");
  }

  // While a staff member views as a player, everything below renders the
  // viewed Trainee (src/features/view-as). Staff without an open view belong
  // in the admin area; the middleware sends them there, this is the backstop.
  const { profile, viewAs, db: supabase } = subject;
  if (!viewAs && (profile?.role === "admin" || profile?.role === "trainer")) {
    redirect("/admin");
  }
  // The menus show the viewed Trainee's phone, never the staff member's.
  const shownUser = viewAs ? { ...user, phone: viewAs.trainee.phone ?? undefined } : user;
  // Only the columns the menus read are sent to the client components.
  const navProfile = profile
    ? ({
        full_name: profile.full_name,
        avatar_url: profile.avatar_url,
        processed_avatar_url: profile.processed_avatar_url,
        profile_completed: profile.profile_completed,
        role: profile.role,
        tour_completed: profile.tour_completed,
        arbox_paid_training: profile.arbox_paid_training,
        arbox_bought_course: profile.arbox_bought_course,
        access_override: profile.access_override,
      } as Profile)
    : null;

  // In a view the staff member stays in the trainee area; the onboarding
  // form is a write.
  if (
    !viewAs &&
    profile &&
    !profile.profile_completed &&
    profile.role !== "admin" &&
    profile.role !== "trainer"
  ) {
    redirect("/onboarding/profile");
  }

  // The middleware is what enforces this; the tier here only decides which nav
  // items are worth showing.
  const tier = resolveAccessTier({
    arboxPaidTraining: profile?.arbox_paid_training ?? false,
    arboxBoughtCourse: profile?.arbox_bought_course ?? false,
    accessOverride: (profile?.access_override ?? null) as AccessOverride,
  });

  // Independent reads; run together so every dashboard render pays for one.
  // The menu shows "קורסים" while any course is published. Locked courses
  // still appear in the list with a lock, so this does not depend on access.
  const isTrainee = profile?.role === "trainee";
  const [canBook, track, { data: publishedCourse, error: coursesError }] = await Promise.all([
    isTrainee ? canBookForUser(subject.userId) : Promise.resolve(false),
    trackForRole(subject.userId, profile?.role),
    supabase
      .from("courses")
      .select("id")
      .eq("is_published", true)
      .limit(1)
      .maybeSingle(),
  ]);
  if (coursesError) {
    console.error("Dashboard layout published courses read failed:", coursesError);
  }
  const capabilities = {
    booking: canBook,
    courses: publishedCourse !== null,
    inPerson: isInPerson(track),
    online: track === "online" || track === "hybrid",
  };
  const firstName = firstNameOf(profile?.full_name ?? null);
  const cookieStore = await cookies();
  const sidebarOpen = cookieStore.get("sidebar_state")?.value !== "false";
  // Set by the sign-in stage for the page load right after the code is accepted.
  const arriving = !viewAs && cookieStore.get(ARRIVAL_COOKIE)?.value === "1";

  return (
    // MotionConfig(reducedMotion="user") so the workout screen's springs and
    // celebration respect prefers-reduced-motion.
    <ViewAsShell viewAs={viewAs}>
    <MotionProvider>
    <SidebarProvider defaultOpen={sidebarOpen} className="trainee-area">
      <DashboardSidebar user={shownUser} profile={navProfile} tier={tier} capabilities={capabilities} />
      <SidebarInset>
        <AppTopBar
          user={shownUser}
          profile={navProfile}
          titles={DASHBOARD_PAGE_TITLES}
          fallbackTitle="ראשי"
        />
        <main id="main-content" tabIndex={-1} className="outline-none container mx-auto px-4 pt-6 pb-20 md:pb-8">
          <TraineeNavProvider value={{ tier, capabilities }}>{children}</TraineeNavProvider>
        </main>
        <DashboardBottomNav tier={tier} capabilities={capabilities} />
      </SidebarInset>
      {arriving && <DashboardArrival />}
      {/* The tour and the survey popup write as they run: never in a view. */}
      {!viewAs && (
        <Suspense fallback={null}>
          <OnboardingTourProvider
            tourCompleted={profile?.tour_completed ?? true}
          />
        </Suspense>
      )}
      {!viewAs && (
        <Suspense fallback={null}>
          <SurveyPromptLoader
            userId={subject.userId}
            tourCompleted={profile?.tour_completed ?? true}
            firstName={firstName}
          />
        </Suspense>
      )}
    </SidebarProvider>
    </MotionProvider>
    </ViewAsShell>
  );
}
