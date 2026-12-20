import Link from "next/link";
import { Suspense } from "react";
import { HomeCard, HomeCardHeading, SectionLabel } from "@/components/dashboard/home-card";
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
  // An online-only trainee has no levels, check-in or clip upload.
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
    <div className="space-y-3">
      {/* Welcome Section */}
      <div data-tour="welcome" className="pb-1">
        <h1 className="text-[28px] font-extrabold leading-tight text-forest">
          היי, {firstName}!
        </h1>
        <p className="text-sm text-muted-foreground">
          {hebrewWeekday(israelToday())} · בוא נעבוד
        </p>
      </div>

      {/* Now: what needs doing today */}
      <TraineeNotices notices={notices} />
      {/* Online intake: fills the nutrition form too, so it replaces that alert until sent */}
      {intakeStatus && <IntakePromptCard status={intakeStatus} />}
      {/* Nutrition Alert */}
      {!hasCompletedNutrition && intakeStatus !== "not_sent" && (
        <HomeCard tone="attention">
          <HomeCardHeading
            icon={Salad}
            tone="attention"
            title="טרם מילאתם שאלון תזונה"
            subtitle="יש למלא את השאלון לפני האימון הראשון"
          />
          <Button asChild variant="brand" size="tap" className="self-start">
            <Link href="/dashboard/forms/nutrition">
              למילוי השאלון
              <ArrowLeft className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </HomeCard>
      )}
      {/* Today's training session (renders nothing when none was built) */}
      <TodayWorkoutCard />
      {inPerson && (
        <Suspense fallback={null}>
          <CheckinSection userId={userId} />
        </Suspense>
      )}

      {/* My week */}
      {canBook && <NextTrainingCard next={nextBooking} />}
      {ownPlan ? <MyPlanCard planQueue={ownPlan} canAskParent={canAskParent} /> : canAskParent && <BuyPlanCard />}

      {/* Me */}
      {inPerson && (
        <LevelCardBoundary>
          <Suspense fallback={<LevelCardSkeleton />}>
            <LevelCardSection traineeId={userId} now={{ date: israelToday(), minutes: israelMinutesOfDay(new Date()) }} />
          </Suspense>
        </LevelCardBoundary>
      )}
      <Suspense fallback={null}>
        <WeeklyReportSection userId={userId} canBook={canBook} onlineOnly={track === "online"} />
      </Suspense>

      {/* Short asks */}
      <Suspense fallback={null}>
        <ParentPhoneSection userId={userId} />
      </Suspense>
      <Suspense fallback={null}>
        <OpenSurveysSection userId={userId} firstName={firstName} />
      </Suspense>
      {/* Nutrition Meeting Banner (1 month after registration) */}
      <NutritionMeetingBanner userCreatedAt={profile?.created_at || ""} />

      {/* Progress */}
      {/* Goals Section */}
      {goalsWithProgress.length > 0 && (
        <div className="space-y-3">
          <SectionLabel>היעדים שלי</SectionLabel>
          <GoalsList
            goals={goalsWithProgress}
            userId={userId}
            variant="dashboard"
          />
        </div>
      )}
      {/* Progress zone */}
      <div className="space-y-3">
        <SectionLabel>ההתקדמות שלי</SectionLabel>
        <AchievementsCard achievements={achievementsData || []} />

        <div className="grid grid-cols-3 gap-3">
          <HomeCard className="items-center gap-0.5 px-3 py-3 text-center">
            <p className="font-display text-[28px] leading-none tabular-nums">{preWorkoutCount || 0}</p>
            <p className="text-xs text-muted-foreground">שאלוני לפני</p>
          </HomeCard>
          <HomeCard className="items-center gap-0.5 px-3 py-3 text-center">
            <p className="font-display text-[28px] leading-none tabular-nums">{postWorkoutCount || 0}</p>
            <p className="text-xs text-muted-foreground">שאלוני אחרי</p>
          </HomeCard>
          <HomeCard className="items-center gap-0.5 px-3 py-3 text-center">
            <p className="font-display text-[28px] leading-none tabular-nums">{videosWatched || 0}</p>
            <p className="text-xs text-muted-foreground">סרטונים</p>
          </HomeCard>
        </div>
      </div>

      {/* Extras */}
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
      <div data-tour="quick-actions" className="space-y-3">
        <SectionLabel>פעולות מהירות</SectionLabel>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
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


      {/* Achievement Celebration (client-side toast) */}
      <AchievementCelebrationClient achievements={achievementsWithDisplay} />

      {/* Payment Status Handler (client-side toast for payment success/cancelled) */}
      <Suspense fallback={null}>
        <PaymentStatusHandler />
      </Suspense>
    </div>
  );
}
