"use client";

import { useState } from "react";
import { AdjustSessionsDialog } from "@/features/plans/components/admin/AdjustSessionsDialog";
import { VoidPlanDialog } from "@/features/plans/components/admin/VoidPlanDialog";
import { PlanHistoryList } from "@/features/plans/components/PlanHistoryList";
import type { AdminPlanRow } from "@/features/plans/lib/actions/admin-plans";
import { PlayerCard } from "./PlayerCard";

/** Every plan the trainee holds, with the corrections a manager may make. */
export function PlanListCard({ history, canManage }: { history: NonNullable<AdminPlanRow["history"]>; canManage: boolean }) {
  const [voidFor, setVoidFor] = useState<string | null>(null);
  const [adjustFor, setAdjustFor] = useState<string | null>(null);
  return (
    <PlayerCard title="כל המסלולים">
      <PlanHistoryList
        rows={history}
        onVoid={canManage ? setVoidFor : undefined}
        onAdjust={canManage ? setAdjustFor : undefined}
      />
      {voidFor && <VoidPlanDialog key={voidFor} planId={voidFor} onClose={() => setVoidFor(null)} />}
      {adjustFor && <AdjustSessionsDialog key={adjustFor} planId={adjustFor} onClose={() => setAdjustFor(null)} />}
    </PlayerCard>
  );
}
