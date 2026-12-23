"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { planActs, type PlanAct, type PlanActKey } from "../../lib/plan-acts";
import type { PlanActsRow } from "../../lib/plan-list";
import { PlanActDialog, PlanActList } from "./PlanActs";

/** What a manager can do with a Plan, each act with what it does; picking one opens its own dialog. */
export function PlanActionsDialog({ row, onClose }: { row: PlanActsRow; onClose: () => void }) {
  const [act, setAct] = useState<PlanActKey | null>(null);
  if (act) return <PlanActDialog act={act} row={row} onClose={onClose} />;

  const acts = planActs(row);
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent dir="rtl">
        <DialogHeader>
          <DialogTitle>פעולות: {row.product.name_he}</DialogTitle>
          <DialogDescription>{row.traineeName}</DialogDescription>
        </DialogHeader>
        {acts.length === 0 && <p className="text-sm text-muted-foreground">המסלול הסתיים, ואין מה לשנות בו.</p>}
        <ActGroup title="שינוי" acts={acts.filter((a) => !a.destructive)} onPick={setAct} />
        <ActGroup title="ביטול" acts={acts.filter((a) => a.destructive)} onPick={setAct} />
      </DialogContent>
    </Dialog>
  );
}

function ActGroup({ title, acts, onPick }: { title: string; acts: PlanAct[]; onPick: (key: PlanActKey) => void }) {
  if (acts.length === 0) return null;
  return (
    <section>
      <h3 className="text-[13px] font-semibold text-muted-foreground">{title}</h3>
      <PlanActList acts={acts} onPick={onPick} />
    </section>
  );
}
