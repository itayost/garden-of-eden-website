"use client";

import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { openFreezeOf, type PlanAct, type PlanActKey } from "../../lib/plan-acts";
import type { PlanActsRow } from "../../lib/plan-list";
import { AdjustSessionsDialog } from "./AdjustSessionsDialog";
import { CancelPlanDialog } from "./CancelPlanDialog";
import { EarlyEndDialog } from "./EarlyEndDialog";
import { EndFreezeDialog } from "./EndFreezeDialog";
import { ExtendPlanDialog } from "./ExtendPlanDialog";
import { FreezeDialog } from "./FreezeDialog";
import { VoidPlanDialog } from "./VoidPlanDialog";

/** The acts of a Plan, each with what it does. */
export function PlanActList({ acts, onPick }: { acts: readonly PlanAct[]; onPick: (key: PlanActKey) => void }) {
  return (
    <ul className="divide-y divide-forest/10">
      {acts.map(({ key, title, hint, destructive }) => (
        <li key={key}>
          <button
            type="button"
            onClick={() => onPick(key)}
            className="flex w-full items-center gap-3 rounded-lg py-2.5 text-start hover:bg-chip/60 focus-visible:outline-2 focus-visible:outline-ring"
          >
            <span className="min-w-0 flex-1">
              <span className={cn("block text-[14.5px] font-semibold", destructive && "text-destructive")}>{title}</span>
              <span className="block text-[13px] text-muted-foreground">{hint}</span>
            </span>
            <ChevronLeft className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  );
}

/** The picked act's own dialog. */
export function PlanActDialog({ act, row, onClose }: { act: PlanActKey; row: PlanActsRow; onClose: () => void }) {
  const { plan, shown, product } = row;
  switch (act) {
    case "extend":
      return (
        <ExtendPlanDialog
          planId={plan.id}
          planName={product.name_he}
          currentEnd={shown.expiresOn}
          storedEnd={plan.ends_on}
          onClose={onClose}
        />
      );
    case "adjust":
      return <AdjustSessionsDialog planId={plan.id} onClose={onClose} />;
    case "freeze":
      return <FreezeDialog planId={plan.id} planName={product.name_he} onClose={onClose} />;
    case "thaw": {
      const freeze = openFreezeOf(row);
      return freeze?.id ? (
        <EndFreezeDialog freezeId={freeze.id} startsOn={freeze.startsOn} planName={product.name_he} onClose={onClose} />
      ) : null;
    }
    case "early_end":
      return <EarlyEndDialog planId={plan.id} onClose={onClose} />;
    case "cancel":
      return <CancelPlanDialog planId={plan.id} onClose={onClose} />;
    case "void":
      return <VoidPlanDialog planId={plan.id} onClose={onClose} />;
  }
}
