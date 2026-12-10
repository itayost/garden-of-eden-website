import Link from "next/link";
import { Suspense } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Salad } from "lucide-react";
import type { PlayerGoalRow } from "@/types/database";
import { hebrewWeekday } from "@/lib/utils/date";
import { israelToday } from "@/lib/utils/tasks";
import { israelMinutesOfDay } from "@/lib/utils/israel-time";
import { ActionTile, type ActionTileIcon } from "@/components/dashboard/ActionTile";
import { LevelCardBoundary } from "@/features/player-levels/components/LevelCardBoundary";
import { LevelCardSection } from "@/features/player-levels/components/LevelCardSection";
import { LevelCardSkeleton } from "@/features/player-levels/components/LevelCardSkeleton";
import { GoalsList, calculateGoalProgress } from "@/features/goals";
import { AchievementsCard, AchievementCelebrationClient, enrichAchievement } from "@/features/achievements";
import { PaymentStatusHandler } from "@/components/payments/PaymentStatusHandler";
import { NutritionMeetingBanner } from "@/features/nutrition";
import { NextGameCard } from "@/components/dashboard/NextGameCard";
import { TodayWorkoutCard } from "@/components/dashboard/workout/TodayWorkoutCard";
import { getOwnNextGame } from "@/features/next-game/lib/actions/next-game";
import { ClipUploadCard } from "@/components/dashboard/ClipUploadCard";
import { MentalRecordingsCard } from "@/components/dashboard/MentalRecordingsCard";
import { getOwnClipWithSignedUrl } from "@/features/clips/lib/actions/clips";
import { loadOwnPlanQueue } from "@/features/plans/lib/queries";
import { MyPlanCard } from "@/features/plans/components/MyPlanCard";
import { BuyPlanCard } from "@/features/plans/components/BuyPlanCard";
import { canAskParentToBuy } from "@/features/plans/lib/can-ask-parent";
import { createAdminClient } from "@/lib/supabase/admin";
import { TraineeNotices } from "@/features/notices/components/TraineeNotices";
import { ParentPhoneSection } from "@/features/parent-phone/components/ParentPhoneSection";
import { WeeklyReportSection } from "@/features/weekly-reports/components/trainee/WeeklyReportSection";
import { CheckinSection } from "@/features/checkins/components/CheckinSection";
import { OpenSurveysSection } from "@/features/surveys/components/trainee/OpenSurveysSection";
import { getMyNoticesAction } from "@/features/notices/lib/notices";
import { NextTrainingCard } from "@/features/booking/components/NextTrainingCard";
import { loadNextBooking } from "@/features/booking/lib/next-booking";
import type { UserAchievementRow } from "@/types/database";
import { firstNameOf } from "@/lib/utils/profile";
import { requireSubject } from "@/features/view-as/lib/subject";
import { trackForRole } from "@/features/branches/lib/track";
import { IntakePromptCard } from "@/features/online-intake/components/IntakePromptCard";
import { ownIntakeStatus } from "@/features/online-intake/lib/queries";
import { isInPerson } from "@/lib/branches/track";

export default async function DashboardPage() {
  // The signed-in Trainee, or the Trainee a staff member views as. Every read
  // below names userId: in a view `supabase` is the service role.
  const subject = await requireSubject("/dashboard");

  // Every read below depends only on the signed-in user, so they all run at
  // once: one round trip of latency instead of five stages in a row.
  const { userId, db: supabase, profile } = subject;
  const [
    { data: nutritionForm },
    { count: preWorkoutCount },
    { count: postWorkoutCount },
    { count: videosWatched },
    { data: goalsData },
    { data: achievementsData },
    nextGame,
    ownClipWithUrl,
    ownPlan,
    booking,
    notices,
    canAskParent,
    track,
    intakeStatus,
  ] = await Promise.all([
    supabase.from("nutrition_forms").select("id").eq("user_id", userId).limit(1).maybeSingle() as unknown as { data: { id: string } | null },
    supabase.from("pre_workout_forms").select("id", { count: "exact", head: true }).eq("user_id", userId) as unknown as { count: number | null },
    supabase.from("post_workout_forms").select("id", { count: "exact", head: true }).eq("user_id", userId) as unknown as { count: number | null },
    supabase.from("video_progress").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("watched", true) as unknown as { count: number | null },
    supabase.from("player_goals").select("*").eq("user_id", userId).order("created_at", { ascending: false }) as unknown as { data: PlayerGoalRow[] | null },
    supabase.from("user_achievements").select("id, achievement_id, badge_type, unlocked_at, celebrated").eq("user_id", userId).order("unlocked_at", { ascending: false }) as unknown as { data: UserAchievementRow[] | null },
    getOwnNextGame(),
    getOwnClipWithSignedUrl(),
    loadOwnPlanQueue(israelToday()),
    loadNextBooking(userId),
    getMyNoticesAction(),
    canAskParentToBuy(createAdminClient(), userId),
    trackForRole(userId, profile?.role),
    ownIntakeStatus(userId, profile?.role),
  ]);
  // An online-only trainee has no levels, weekly report, check-in or clip upload.
  const inPerson = isInPerson(track);
  const canBook = booking.canBook;
  const nextBooking = booking.next;

  // Calculate goal progress for display
  const goalsWithProgress = (goalsData || []).map(calculateGoalProgress);

  // Enrich achievements with display info
  const achievementsWithDisplay = (achievementsData || []).map(enrichAchievement);

  const hasCompletedNutrition = !!nutritionForm;

  const quickActions: Array<{
    title: string;
    description: string;
    icon: ActionTileIcon;
    href: string;
    completed?: boolean;
  }> = [
    {
      title: "שאלון לפני אימון",
      description: "מלאו לפני כל אימון",
      icon: "activity",
      href: "/dashboard/forms/pre-workout",
    },
    {
      title: "שאלון אחרי אימון",
      description: "מלאו אחרי כל אימון",
      icon: "clipboard-check",
      href: "/dashboard/forms/post-workout",
    },
    {
      title: "שאלון תזונה",
      description: hasCompletedNutrition ? "אין צורך למלא שוב" : "חובה באימון ראשון",
      icon: "salad",
      href: "/dashboard/forms/nutrition",
      completed: hasCompletedNutrition,
    },
    {
      title: "סרטוני תרגילים",
      description: "תרגילים לעשות בבית",
      icon: "video",
      href: "/dashboard/videos",
    },
  ];

  const firstName = firstNameOf(profile?.full_name ?? null);

  return (
    <div className="space-y-6 md:space-y-8">
      {/* Welcome Section — opens like a game's title screen, not a dashboard */}
      <div data-tour="welcome">
        <h1 className="font-display text-3xl text-forest sm:text-4xl">
          היי, {firstName}!
        </h1>
        <p className="text-sm text-muted-foreground">
          {hebrewWeekday(israelToday())} · בוא נעבוד
        </p>
      </div>

      <TraineeNotices notices={notices} />
      {inPerson && (
        <LevelCardBoundary>
          <Suspense fallback={<LevelCardSkeleton />}>
            <LevelCardSection traineeId={userId} now={{ date: israelToday(), minutes: israelMinutesOfDay(new Date()) }} />
          </Suspense>
        </LevelCardBoundary>
      )}
      <Suspense fallback={null}>
        <ParentPhoneSection userId={userId} />
      </Suspense>
      {inPerson && (
        <Suspense fallback={null}>
          <WeeklyReportSection userId={userId} canBook={canBook} />
        </Suspense>
      )}
      <Suspense fallback={null}>
        <OpenSurveysSection userId={userId} firstName={firstName} />
      </Suspense>
      {inPerson && (
        <Suspense fallback={null}>
          <CheckinSection userId={userId} />
        </Suspense>
      )}
      {canBook && <NextTrainingCard next={nextBooking} />}
      {ownPlan ? <MyPlanCard planQueue={ownPlan} canAskParent={canAskParent} /> : canAskParent && <BuyPlanCard />}

      {/* Online intake: fills the nutrition form too, so it replaces that alert until sent */}
      {intakeStatus && <IntakePromptCard status={intakeStatus} />}

      {/* Nutrition Alert */}
      {!hasCompletedNutrition && intakeStatus !== "not_sent" && (
        <Card className="border-orange-500/50 bg-orange-500/5">
          <CardContent className="flex flex-col sm:flex-row sm:items-center gap-4 py-4">
            <div className="flex items-center gap-4 flex-1">
              <div className="bg-orange-500 rounded-full p-2 shrink-0">
                <Salad className="h-6 w-6 text-white" />
              </div>
              <div>
                <p className="font-semibold">טרם מילאתם שאלון תזונה</p>
                <p className="text-sm text-muted-foreground">
                  יש למלא את השאלון לפני האימון הראשון
                </p>
              </div>
            </div>
            <Button asChild className="shrink-0 self-start sm:self-auto">
              <Link href="/dashboard/forms/nutrition">
                למילוי השאלון
                <ArrowLeft className="mr-2 h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Nutrition Meeting Banner (1 month after registration) */}
      <NutritionMeetingBanner userCreatedAt={profile?.created_at || ""} />

      {/* Today's training session (renders nothing when none was built) */}
      <TodayWorkoutCard />

      {/* Next Game */}
      <NextGameCard
        game={
          nextGame
            ? { game_date: nextGame.game_date, opponent: nextGame.opponent }
            : null
        }
      />

      {/* Trainee Clip */}
      {inPerson && (
        <ClipUploadCard
          clip={
            ownClipWithUrl
              ? {
                  uploaded_at: ownClipWithUrl.clip.uploaded_at,
                  mime_type: ownClipWithUrl.clip.mime_type,
                  signedUrl: ownClipWithUrl.signedUrl,
                }
              : null
          }
        />
      )}

      {/* Mental Session Recordings */}
      <MentalRecordingsCard />

      {/* Quick Actions — unified ActionTile grid */}
      <div data-tour="quick-actions">
        <p className="mb-3 text-[11px] font-bold tracking-widest text-muted-foreground">
          פעולות מהירות
        </p>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {quickActions.map((action) => (
            <ActionTile
              key={action.href}
              href={action.href}
              icon={action.icon}
              title={action.title}
              subtitle={action.description}
              completed={action.completed}
            />
          ))}
        </div>
      </div>

      {/* Progress zone — the kid's pride cards, finally on fire */}
      <div>
        <p className="mb-3 text-[11px] font-bold tracking-widest text-muted-foreground">
          ההתקדמות שלי
        </p>
        <AchievementsCard achievements={achievementsData || []} />

        <div className="mt-3 grid grid-cols-3 gap-3">
          <Card className="rounded-2xl py-0">
            <CardContent className="px-3 py-2.5 text-center">
              <p className="text-xl font-extrabold text-forest tabular-nums">
                {preWorkoutCount || 0}
              </p>
              <p className="text-[10px] text-muted-foreground">שאלוני לפני</p>
            </CardContent>
          </Card>
          <Card className="rounded-2xl py-0">
            <CardContent className="px-3 py-2.5 text-center">
              <p className="text-xl font-extrabold text-forest tabular-nums">
                {postWorkoutCount || 0}
              </p>
              <p className="text-[10px] text-muted-foreground">שאלוני אחרי</p>
            </CardContent>
          </Card>
          <Card className="rounded-2xl py-0">
            <CardContent className="px-3 py-2.5 text-center">
              <p className="text-xl font-extrabold text-forest tabular-nums">
                {videosWatched || 0}
              </p>
              <p className="text-[10px] text-muted-foreground">סרטונים</p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Goals Section */}
      {goalsWithProgress.length > 0 && (
        <div>
          <h2 className="text-xl font-semibold mb-4">היעדים שלי</h2>
          <GoalsList
            goals={goalsWithProgress}
            userId={userId}
            variant="dashboard"
          />
        </div>
      )}

      {/* Achievement Celebration (client-side toast) */}
      <AchievementCelebrationClient achievements={achievementsWithDisplay} />

      {/* Payment Status Handler (client-side toast for payment success/cancelled) */}
      <Suspense fallback={null}>
        <PaymentStatusHandler />
      </Suspense>
    </div>
  );
}
