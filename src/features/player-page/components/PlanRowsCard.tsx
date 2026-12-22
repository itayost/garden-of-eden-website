"use client";

import { useState } from "react";
import { Ellipsis } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AdjustSessionsDialog } from "@/features/plans/components/admin/AdjustSessionsDialog";
import { ExtendPlanDialog } from "@/features/plans/components/admin/ExtendPlanDialog";
import { VoidPlanDialog } from "@/features/plans/components/admin/VoidPlanDialog";
import type { StoredPlan } from "@/features/plans/lib/queries";
import type { PlanHistoryRow, PlanHistoryState } from "@/lib/plans/plan-history";
import { shortSpan } from "@/lib/utils/iso-date";
import { planRowActions, planUse, waitingReason, type PlanRowAction } from "../lib/plan-rows";
import { CARD_LINK_CLASS, PlayerCard, StateChip, type ChipTone } from "./PlayerCard";

export interface PlanRowItem {
  row: PlanHistoryRow<StoredPlan>;
  /** Admin, or Branch manager of the plan's branch. */
  canManage: boolean;
  /** Null when there is none, or when the payments card beside it shows it. */
  receiptUrl: string | null;
}

const STATE: Record<PlanHistoryState, { label: string; tone: ChipTone }> = {
  current: { label: "פעיל", tone: "done" },
  queued: { label: "ממתין", tone: "neutral" },
  ended: { label: "הסתיים", tone: "neutral" },
  ended_early: { label: "הסתיים מוקדם", tone: "neutral" },
  never_runs: { label: "לא יופעל", tone: "danger" },
  cancelled: { label: "בוטל", tone: "neutral" },
  voided: { label: "הרישום בוטל", tone: "neutral" },
  addon: { label: "תוספת", tone: "neutral" },
};

const ACTION_LABEL: Record<PlanRowAction, string> = {
  extend: "שינוי תוקף",
  adjust: "תיקון יתרה",
  void: "ביטול רישום",
};

interface PlanRowsCardProps {
  title: string;
  items: readonly PlanRowItem[];
  /** The state of the plan the page's card shows, which the first row may wait behind. */
  behind?: PlanHistoryState | null;
  className?: string;
}

/** Plans of the trainee as rows: how each stands, its dates, how much was used, and a manager's corrections. */
export function PlanRowsCard({ title, items, behind = null, className }: PlanRowsCardProps) {
  const [open, setOpen] = useState<{ action: PlanRowAction; row: PlanRowItem["row"] } | null>(null);
  const close = () => setOpen(null);

  return (
    <PlayerCard title={title} className={className}>
      <ul className="-my-3 divide-y divide-forest/10">
        {items.map(({ row, canManage, receiptUrl }, i) => {
          const { plan } = row;
          const name = plan.product?.name_he ?? "מסלול";
          const state = STATE[row.state];
          const reason = waitingReason(row, i === 0 ? behind : items[i - 1].row.state);
          const use = planUse(row);
          const actions = canManage ? planRowActions(row) : [];
          return (
            <li key={plan.id} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-[14.5px] font-semibold">{name}</span>
                  <StateChip tone={state.tone}>{state.label}</StateChip>
                </p>
                {reason && <p className="text-[13.5px]">{reason}</p>}
                <p className="text-[13.5px] text-muted-foreground">
                  {shortSpan(row.startsOn, row.endsOn)}
                </p>
                {(use || receiptUrl) && (
                  <p className="flex flex-wrap items-center gap-x-3 text-[13.5px] text-muted-foreground">
                    {use}
                    {receiptUrl && (
                      <a href={receiptUrl} target="_blank" rel="noreferrer" className={CARD_LINK_CLASS} aria-label={`קבלה, ${name}`}>
                        קבלה
                      </a>
                    )}
                  </p>
                )}
              </div>
              {actions.length > 0 && (
                <DropdownMenu dir="rtl">
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="tap" className="w-11 shrink-0 px-0 has-[>svg]:px-0" aria-label={`פעולות, ${name}`}>
                      <Ellipsis aria-hidden="true" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="min-w-44">
                    {actions.map((action) => (
                      <DropdownMenuItem key={action} className="min-h-11" onSelect={() => setOpen({ action, row })}>
                        {ACTION_LABEL[action]}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </li>
          );
        })}
      </ul>
      {open?.action === "extend" && (
        <ExtendPlanDialog
          planId={open.row.plan.id}
          planName={open.row.plan.product?.name_he ?? "מסלול"}
          currentEnd={open.row.endsOn}
          storedEnd={open.row.plan.ends_on}
          onClose={close}
        />
      )}
      {open?.action === "adjust" && <AdjustSessionsDialog planId={open.row.plan.id} onClose={close} />}
      {open?.action === "void" && <VoidPlanDialog planId={open.row.plan.id} onClose={close} />}
    </PlayerCard>
  );
}
