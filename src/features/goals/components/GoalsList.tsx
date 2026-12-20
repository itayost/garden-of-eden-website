"use client";

import { Target } from "lucide-react";
import { HomeCard, HomeCardHeading } from "@/components/dashboard/home-card";
import type { GoalsListProps } from "../types";
import { GoalCard } from "./GoalCard";
import { GoalCelebrationClient } from "./GoalCelebrationClient";

/**
 * Displays a list of goals
 * Used on player dashboard
 */
export function GoalsList({ goals, userId, variant = "dashboard" }: GoalsListProps) {
  // Separate active and achieved goals
  const activeGoals = goals.filter((g) => !g.is_achieved);
  const achievedGoals = goals.filter((g) => g.is_achieved);

  if (goals.length === 0) {
    return (
      <HomeCard>
        <HomeCardHeading
          icon={Target}
          title="היעדים שלי"
          subtitle="אין יעדים פעילים כרגע. המאמן יוכל להגדיר לך יעדים חדשים"
        />
      </HomeCard>
    );
  }

  const isDashboard = variant === "dashboard";

  return (
    <>
      <GoalCelebrationClient goals={goals} userId={userId} />

      {/* The page names the section ("היעדים שלי"), so the card carries no title of its own. */}
      <HomeCard className="gap-4">
        {activeGoals.length > 0 && (
          <div className="space-y-3">
            {!isDashboard && (
              <h3 className="text-[13px] font-bold text-muted-foreground">
                יעדים פעילים
              </h3>
            )}
            {activeGoals.map((goal) => (
              <GoalCard
                key={goal.id}
                goal={goal}
                compact={isDashboard}
              />
            ))}
          </div>
        )}

        {achievedGoals.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-[13px] font-bold text-muted-foreground">
              יעדים שהושגו
            </h3>
            {achievedGoals.slice(0, isDashboard ? 2 : undefined).map((goal) => (
              <GoalCard
                key={goal.id}
                goal={goal}
                compact={isDashboard}
              />
            ))}
            {isDashboard && achievedGoals.length > 2 && (
              <p className="text-xs text-muted-foreground text-center">
                + {achievedGoals.length - 2} יעדים נוספים שהושגו
              </p>
            )}
          </div>
        )}
      </HomeCard>
    </>
  );
}
