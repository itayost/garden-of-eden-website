import { Suspense, type ReactNode } from "react";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { shortDateIn } from "@/lib/utils/iso-date";
import { israelToday } from "@/lib/utils/tasks";
import { isValidUUID } from "@/lib/utils/uuid";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { User } from "lucide-react";
import { UserEditForm } from "@/components/admin/UserEditForm";
import { ActivityLogTable } from "@/components/admin/ActivityLogTable";
import { UserActionsCard } from "@/components/admin/users/UserActionsCard";
import { AccessTierCard } from "@/components/admin/users/AccessTierCard";
import { CourseAccessCard } from "@/components/admin/users/CourseAccessCard";
import { getCourseAccessContext } from "@/features/course/lib/course-access-context";
import { TraineeImageSection } from "@/components/admin/users/TraineeImageSection";
import { TraineeNotesCard } from "@/components/admin/users/TraineeNotesCard";
import { CommunicationHistoryCard } from "@/components/admin/users/CommunicationHistoryCard";
import { NextGameAdminCard } from "@/components/admin/NextGameAdminCard";
import { ClipPlaybackCard } from "@/components/admin/ClipPlaybackCard";
import { RadarStatsChartWrapper } from "./RadarStatsChartWrapper";
import { getPlayerRatings } from "@/lib/utils/get-player-ratings";
import { parseAccessOverride } from "@/lib/access/course-access";
import type { Profile, UserRole } from "@/types/database";
import { listActiveBranchOptionsAction } from "@/features/branches/lib/actions/list-branches";
import { loadBranchIdsByProfile, loadManagedBranchIds } from "@/features/branches/lib/memberships";
import { createAdminClient } from "@/lib/supabase/admin";
import { getBranchScopeAction } from "@/lib/actions/shared";
import { allowedBranches } from "@/lib/branches/resolve-branch";
import { getPlayerPlansAction } from "@/features/plans/lib/actions/admin-plans";
import { getTraineeHealthAction } from "@/features/plans/lib/actions/trainee-health";
import { canManageBranches, isInBranchScope } from "@/lib/branches/branch-scope";
import { HealthCard } from "@/features/plans/components/HealthCard";
import { OnlineIntakeCard } from "@/features/online-intake/components/OnlineIntakeCard";
import { getIntakeForStaffAction } from "@/features/online-intake/lib/actions/staff-intake";
import { trackForUser } from "@/features/branches/lib/track";
import { trainsOnline } from "@/lib/branches/track";
import { intakeStatus } from "@/features/online-intake/lib/status";
import { CardSkeleton } from "@/features/player-page/components/CardSkeleton";
import { PlanListCard } from "@/features/player-page/components/PlanListCard";
import { PlayerCard } from "@/features/player-page/components/PlayerCard";
import { BackToUsers, PlayerHeader } from "@/features/player-page/components/PlayerHeader";
import { PlayerNotices } from "@/features/player-page/components/PlayerNotices";
import { PlayerPlanCard } from "@/features/player-page/components/PlayerPlanCard";
import { PlayerTabs } from "@/features/player-page/components/PlayerTabs";
import { RecentNotesCard } from "@/features/player-page/components/RecentNotesCard";
import { RecentTrainingsCard } from "@/features/player-page/components/RecentTrainingsCard";
import { TrainingsTabCards } from "@/features/player-page/components/TrainingsTabCards";
import { UserSummaryCard } from "@/features/player-page/components/UserSummaryCard";
import { playerTabFrom } from "@/features/player-page/lib/tabs";
import { TraineeCheckinsCard } from "@/features/checkins/components/TraineeCheckinsCard";
import { getCurrentProfile, getCurrentUser } from "@/lib/supabase/current-user";

interface UserEditPageProps {
  params: Promise<{ userId: string }>;
  searchParams: Promise<{ tab?: string | string[] }>;
}

export default async function UserEditPage({ params, searchParams }: UserEditPageProps) {
  const { userId } = await params;

  // Validate userId is a proper UUID
  if (!isValidUUID(userId)) {
    notFound();
  }

  const supabase = await createClient();

  // Get current user and verify admin role
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    redirect("/login");
  }

  // The caller's role, the profile being opened, and the branch data the
  // checks below need are independent reads: one round trip for all of them.
  // Memberships are read through the service role: a trainer cannot read
  // another user's profile_branches rows through RLS. Nothing is rendered
  // until the checks below pass.
  const adminClient = createAdminClient();
  const [
    currentProfile,
    { data: userToEdit },
    activeBranches,
    membershipMap,
    scopeResult,
  ] = await Promise.all([
    getCurrentProfile(),
    supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single() as unknown as Promise<{ data: Profile | null }>,
    listActiveBranchOptionsAction(),
    loadBranchIdsByProfile(adminClient, [userId]),
    getBranchScopeAction(),
  ]);

  if (currentProfile?.role !== "admin" && currentProfile?.role !== "trainer") {
    redirect("/dashboard");
  }

  const isAdmin = currentProfile?.role === "admin";

  if (!userToEdit) {
    notFound();
  }

  // Trainers can only access trainee profiles
  if (!isAdmin && userToEdit.role !== "trainee") {
    redirect("/admin/users");
  }

  if ("error" in scopeResult) redirect("/admin/users");
  const scope = scopeResult.data.scope;
  const initialBranchIds = membershipMap.get(userId) ?? [];

  // A trainer reaches only trainees in their branches, and may toggle only
  // those branches on the form; the action preserves the rest. Same rule as
  // isTraineeInScope(), on the memberships already read above.
  if (!isAdmin && !isInBranchScope(scope, initialBranchIds)) {
    redirect("/admin/users");
  }

  const branches = allowedBranches(scope, activeBranches);
  const isTrainee = userToEdit.role === "trainee";

  // Everything the cards need, at once. The plan and health loaders are
  // branch scoped, so a trainer sees them for their own trainees only.
  const [courseCtx, initialManagedBranchIds, ratingsResult, { row: planRow, history: planList }, health, intake, track] = await Promise.all([
    // Course access, for the card staff see on a trainee. The rule is on once
    // a good sweep is a week old; until then the card says the old rule holds.
    isTrainee ? getCourseAccessContext() : null,
    // Only an Admin sees or sets which branches a trainer manages.
    isAdmin && userToEdit.role === "trainer"
      ? loadManagedBranchIds(adminClient, userId)
      : ([] as string[]),
    // Player ratings for the radar chart (trainees only)
    isTrainee ? getPlayerRatings(supabase, userToEdit.id) : null,
    isTrainee ? getPlayerPlansAction(userId) : { row: null, history: [] },
    isTrainee ? getTraineeHealthAction(userId) : null,
    // The online intake, when one was sent; scoped like the health card.
    isTrainee ? getIntakeForStaffAction(userId) : null,
    // An online or hybrid trainee has no calendar Slot to open the builder
    // from, so the page links to their week (online track, stage 3).
    isTrainee ? trackForUser(userId) : ("none" as const),
  ]);

  const stats = ratingsResult
    ? {
        pace: ratingsResult.ratings.pace,
        shooting: ratingsResult.ratings.shooting,
        passing: ratingsResult.ratings.passing,
        dribbling: ratingsResult.ratings.dribbling,
        defending: ratingsResult.ratings.defending,
        physical: ratingsResult.ratings.physical,
      }
    : null;

  const hasIntakeHold = intake !== null && intakeStatus(intake.intake) === "waiting_doctor";
  const branchNames = activeBranches.filter((b) => initialBranchIds.includes(b.id)).map((b) => b.nameHe);

  const detailsForm = (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <User className="h-5 w-5" />
          עריכת פרטי משתמש
        </CardTitle>
        <CardDescription>עדכון פרטים אישיים, תפקיד וסטטוס המשתמש</CardDescription>
      </CardHeader>
      <CardContent>
        <UserEditForm
          user={userToEdit}
          currentUserRole={currentProfile?.role as UserRole}
          branches={branches}
          initialBranchIds={initialBranchIds}
          initialManagedBranchIds={initialManagedBranchIds}
        />
      </CardContent>
    </Card>
  );
  const image = (
    <TraineeImageSection
      traineeUserId={userId}
      traineeName={userToEdit.full_name || "משתמש"}
      currentAvatarUrl={userToEdit.avatar_url}
    />
  );
  const activity = (
    <PlayerCard title="היסטוריית פעילות">
      <Suspense fallback={<Skeleton className="h-40 w-full" />}>
        <ActivityLogTable userId={userId} limit={10} />
      </Suspense>
    </PlayerCard>
  );
  const adminActions = isAdmin && <UserActionsCard user={userToEdit} currentUserId={currentUser.id} />;

  // Staff accounts have none of the trainee cards: one page, no tabs.
  if (!isTrainee) {
    return (
      <div className="space-y-5">
        <div>
          <BackToUsers />
          <h1 className="text-2xl font-extrabold lg:text-[30px]">{userToEdit.full_name || "משתמש ללא שם"}</h1>
        </div>
        <TwoColumns main={<>{detailsForm}{adminActions}</>} side={<>{image}<UserSummaryCard user={userToEdit} />{activity}</>} />
      </div>
    );
  }

  const canManagePlan =
    planRow !== null &&
    canManageBranches(currentProfile?.role ?? "", scopeResult.data.managedBranchIds, [planRow.plan.branch_id]);
  const isOnline = trainsOnline(track);

  return (
    <div className="space-y-4 lg:space-y-5">
      <PlayerHeader
        player={userToEdit}
        branchNames={branchNames}
        isAdmin={isAdmin}
        hasPlan={planRow !== null}
        guardian={health?.guardianPhone ? { name: health.guardianName, phone: health.guardianPhone } : null}
      />
      <PlayerTabs
        initialTab={playerTabFrom((await searchParams).tab)}
        notices={<PlayerNotices medicalNotes={health?.medicalNotes ?? null} waitingDoctor={hasIntakeHold} />}
        panels={{
          // On a phone the two columns become one list, in the order staff need it.
          overview: (
            <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-5">
              <div className="contents lg:flex lg:flex-col lg:gap-5">
                <div className="order-1">
                  <PlayerPlanCard row={planRow} canManage={canManagePlan} linkedPlans={planList.length} />
                </div>
                <div className="order-3">
                  <Suspense fallback={<CardSkeleton title="אימונים" rows={5} />}>
                    <RecentTrainingsCard traineeId={userId} trainsOnline={isOnline} arboxUserId={userToEdit.arbox_user_id} />
                  </Suspense>
                </div>
                <div className="order-4">
                  <Suspense fallback={<CardSkeleton title="הערות מאמנים" rows={2} />}>
                    <RecentNotesCard traineeId={userId} />
                  </Suspense>
                </div>
              </div>
              <div className="contents lg:flex lg:flex-col lg:gap-5">
                {health && (
                  <div className="order-2">
                    <HealthCard traineeId={userId} health={health} />
                  </div>
                )}
                <div className="order-5">
                  <Suspense fallback={<CardSkeleton title="המשחק הבא" rows={1} />}>
                    <NextGameAdminCard userId={userId} />
                  </Suspense>
                </div>
                {stats && (
                  <div className="order-7">
                    <PlayerCard
                      title="דירוג שחקן"
                      subtitle={ratingsResult?.assessedOn && `לפי המבדק מ-${shortDateIn(ratingsResult.assessedOn, israelToday())}`}
                    >
                      {Object.values(stats).some((value) => value !== null) ? (
                        <RadarStatsChartWrapper stats={stats} />
                      ) : (
                        <p className="text-sm text-muted-foreground">אין דירוג עדיין, הוא מחושב מהמבדק הראשון</p>
                      )}
                    </PlayerCard>
                  </div>
                )}
                <div className="order-6 lg:order-8">
                  <Suspense fallback={<CardSkeleton title="צ׳ק-אין, 7 ימים" />}>
                    <TraineeCheckinsCard traineeId={userId} />
                  </Suspense>
                </div>
              </div>
            </div>
          ),
          trainings: (
            <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-5">
              <div className="contents lg:flex lg:flex-col lg:gap-5">
                <Suspense fallback={<CardSkeleton title="מה היה" rows={6} />}>
                  <TrainingsTabCards traineeId={userId} trainsOnline={isOnline} arboxUserId={userToEdit.arbox_user_id} />
                </Suspense>
              </div>
              <Suspense fallback={<CardSkeleton title="הסרטון של השחקן" />}>
                <ClipPlaybackCard userId={userId} />
              </Suspense>
            </div>
          ),
          plans: (
            <div className="flex flex-col gap-4 lg:gap-5">
              <PlayerPlanCard row={planRow} canManage={canManagePlan} />
              {planList.length > 0 && <PlanListCard history={planList} canManage={canManagePlan} />}
            </div>
          ),
          notes: (
            <div className="grid items-start gap-4 lg:grid-cols-2 lg:gap-5">
              <TraineeNotesCard traineeId={userId} currentUserId={currentUser.id} isAdmin={isAdmin} />
              <CommunicationHistoryCard traineeId={userId} currentUserId={currentUser.id} isAdmin={isAdmin} />
            </div>
          ),
          details: (
            <TwoColumns
              main={
                <>
                  {/* A trainee waiting for a doctor is why someone opens this tab. */}
                  {intake && hasIntakeHold && <OnlineIntakeCard traineeId={userId} view={intake} />}
                  {detailsForm}
                  {intake && !hasIntakeHold && <OnlineIntakeCard traineeId={userId} view={intake} />}
                </>
              }
              side={image}
            />
          ),
          access: (
            <TwoColumns
              main={
                <>
                  {/* Which content this trainee can reach, and why (admin only) */}
                  {isAdmin && (
                    <AccessTierCard
                      userId={userId}
                      arboxPaidTraining={userToEdit.arbox_paid_training}
                      arboxBoughtCourse={userToEdit.arbox_bought_course}
                      accessOverride={parseAccessOverride(userToEdit.access_override)}
                      arboxUserId={userToEdit.arbox_user_id}
                      syncedAt={userToEdit.arbox_access_synced_at}
                    />
                  )}
                  {/* Whether this trainee trains now, and the admin's mark (set by admins; trainers see it) */}
                  {courseCtx !== null && (
                    <CourseAccessCard
                      userId={userId}
                      seenTrainingOn={userToEdit.course_seen_training_on}
                      accessUntil={userToEdit.course_access_until}
                      lastGoodSweepOn={courseCtx.lastGoodSweepOn}
                      canEdit={isAdmin}
                      today={courseCtx.today}
                    />
                  )}
                  {activity}
                  {adminActions}
                </>
              }
              side={<UserSummaryCard user={userToEdit} />}
            />
          ),
        }}
      />
    </div>
  );
}

/** A tab's wide column and its narrow one; one list on a phone. */
function TwoColumns({ main, side }: { main: ReactNode; side: ReactNode }) {
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-5">
      <div className="flex min-w-0 flex-col gap-4 lg:gap-5">{main}</div>
      <div className="flex min-w-0 flex-col gap-4 lg:gap-5">{side}</div>
    </div>
  );
}
