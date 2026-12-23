"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { DeleteConfirmDialog } from "@/components/admin/DeleteConfirmDialog";
import { Button } from "@/components/ui/button";
import { PlayerCard } from "@/features/player-page/components/PlayerCard";
import type { GoalManagementPanelProps, PlayerGoalWithProgress } from "../types";
import { calculateGoalProgress } from "../lib/utils/goal-utils";
import { deleteGoal } from "../lib/actions/delete-goal";
import { GoalRow } from "./GoalRow";
import { SetGoalDialog } from "./SetGoalDialog";

/**
 * The staff card of a player's goals: the open Goal proposals (`children`)
 * first, then the running goals, then the achieved ones.
 */
export function GoalManagementPanel({
  userId,
  currentMetrics,
  existingGoals,
  children,
}: GoalManagementPanelProps) {
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<PlayerGoalWithProgress | null>(null);

  const goals = existingGoals.map(calculateGoalProgress);
  const active = goals.filter((goal) => !goal.is_achieved);
  const achieved = goals.filter((goal) => goal.is_achieved);

  const remove = async (goal: PlayerGoalWithProgress) => {
    const result = await deleteGoal(goal.id);
    return result.success ? { success: true as const } : { error: result.error || "שגיאה במחיקת היעד" };
  };

  return (
    <PlayerCard
      title="יעדים"
      end={
        <Button type="button" variant="outline" className="h-11 rounded-xl font-bold lg:h-9" onClick={() => setAdding(true)}>
          <Plus aria-hidden="true" />
          יעד חדש
        </Button>
      }
    >
      <div className="divide-y divide-forest/10">
        {children}
        <section className="py-3 first:pt-0 last:pb-0">
          <h3 className="text-sm font-bold">יעדים פעילים</h3>
          {active.length === 0 ? (
            <p className="mt-1 text-sm text-muted-foreground">אין יעדים פעילים.</p>
          ) : (
            <ul className="divide-y divide-forest/10">
              {active.map((goal) => (
                <GoalRow key={goal.id} goal={goal} onDelete={() => setDeleting(goal)} />
              ))}
            </ul>
          )}
        </section>
        {achieved.length > 0 && (
          <section className="py-3 last:pb-0">
            <h3 className="text-sm font-bold">יעדים שהושגו</h3>
            <ul className="divide-y divide-forest/10">
              {achieved.map((goal) => (
                <GoalRow key={goal.id} goal={goal} onDelete={() => setDeleting(goal)} />
              ))}
            </ul>
          </section>
        )}
      </div>

      <SetGoalDialog
        userId={userId}
        open={adding}
        onOpenChange={setAdding}
        currentMetrics={currentMetrics}
        existingGoals={existingGoals}
      />
      {deleting && (
        <DeleteConfirmDialog
          title={`למחוק את היעד ${deleting.metric_label_he}?`}
          description={`היעד: ${deleting.target_value} ${deleting.unit}. אי אפשר לשחזר אותו.`}
          confirmLabel="מחיקה"
          successMessage="היעד נמחק"
          errorMessage="שגיאה במחיקת היעד"
          onDelete={() => remove(deleting)}
          onClose={() => setDeleting(null)}
        />
      )}
    </PlayerCard>
  );
}
