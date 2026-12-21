import type { Metadata } from "next";
import { Suspense } from "react";
import { HubTabs } from "@/components/dashboard/HubTabs";
import { SectionLabel } from "@/components/dashboard/home-card";
import { LevelCardBoundary } from "@/features/player-levels/components/LevelCardBoundary";
import { LevelCardSection } from "@/features/player-levels/components/LevelCardSection";
import { LevelCardSkeleton } from "@/features/player-levels/components/LevelCardSkeleton";
import { GoalsList, calculateGoalProgress } from "@/features/goals";
import { AchievementsCard } from "@/features/achievements";
import { requireSubject } from "@/features/view-as/lib/subject";
import { trackForRole } from "@/features/branches/lib/track";
import { isInPerson } from "@/lib/branches/track";
import { israelToday } from "@/lib/utils/tasks";
import { israelMinutesOfDay } from "@/lib/utils/israel-time";
import type { PlayerGoalRow, UserAchievementRow } from "@/types/database";

export const metadata: Metadata = {
  title: "התקדמות | Garden of Eden",
};

// Depends on the signed-in trainee (or the trainee a staff member views as).
export const dynamic = "force-dynamic";

/**
 * "הרמה שלי", the first tab of התקדמות: level, goals and badges in one place.
 * An online-only trainee has no levels, so they see goals and badges only.
 */
export default async function ProgressPage() {
  const { userId, db: supabase, profile } = await requireSubject("/dashboard/progress");

  const [{ data: goalsData }, { data: achievementsData }, track] = await Promise.all([
    supabase
      .from("player_goals")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }) as unknown as { data: PlayerGoalRow[] | null },
    supabase
      .from("user_achievements")
      .select("id, achievement_id, badge_type, unlocked_at, celebrated")
      .eq("user_id", userId)
      .order("unlocked_at", { ascending: false }) as unknown as { data: UserAchievementRow[] | null },
    trackForRole(userId, profile?.role),
  ]);

  const goals = (goalsData || []).map(calculateGoalProgress);

  return (
    <div className="space-y-3">
      <HubTabs />
      {isInPerson(track) && (
        <LevelCardBoundary>
          <Suspense fallback={<LevelCardSkeleton />}>
            <LevelCardSection
              traineeId={userId}
              now={{ date: israelToday(), minutes: israelMinutesOfDay(new Date()) }}
            />
          </Suspense>
        </LevelCardBoundary>
      )}
      <div className="space-y-3">
        <SectionLabel>היעדים שלי</SectionLabel>
        <GoalsList goals={goals} userId={userId} variant="dashboard" />
      </div>
      <div className="space-y-3">
        <SectionLabel>הישגים</SectionLabel>
        <AchievementsCard achievements={achievementsData || []} />
      </div>
    </div>
  );
}
