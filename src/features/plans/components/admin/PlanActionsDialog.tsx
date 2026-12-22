"use client";

import { useState, type ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatDate } from "@/lib/utils/date";
import { cn } from "@/lib/utils";
import type { AdminPlanRow } from "../../lib/actions/admin-plans";
import { AdjustSessionsDialog } from "./AdjustSessionsDialog";
import { CancelPlanDialog } from "./CancelPlanDialog";
import { EarlyEndDialog } from "./EarlyEndDialog";
import { EndFreezeDialog } from "./EndFreezeDialog";
import { ExtendPlanDialog } from "./ExtendPlanDialog";
import { FreezeDialog } from "./FreezeDialog";
import { VoidPlanDialog } from "./VoidPlanDialog";

type PlanAct = "extend" | "adjust" | "freeze" | "thaw" | "early_end" | "cancel" | "void";

/** What a manager can do with a Plan, each act with what it does; picking one opens its own dialog. */
export function PlanActionsDialog({ row, onClose }: { row: AdminPlanRow; onClose: () => void }) {
  const [act, setAct] = useState<PlanAct | null>(null);
  const { plan, shown, product } = row;
  const openFreeze = plan.freezes?.find((f) => f.endsOn === null) ?? null;

  // A new end date and an Adjustment only on a Plan still running.
  const live = plan.status === "active" && !plan.ended_on;
  // An Add-on runs outside the queue: nothing waits behind it, and a Freeze moves only a queued Plan.
  const inQueue = plan.kind !== "addon";
  const canVoid = plan.status !== "voided" && !plan.ended_on;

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
    case "thaw":
      return openFreeze?.id ? (
        <EndFreezeDialog freezeId={openFreeze.id} startsOn={openFreeze.startsOn} planName={product.name_he} onClose={onClose} />
      ) : null;
    case "early_end":
      return <EarlyEndDialog planId={plan.id} onClose={onClose} />;
    case "cancel":
      return <CancelPlanDialog planId={plan.id} onClose={onClose} />;
    case "void":
      return <VoidPlanDialog planId={plan.id} onClose={onClose} />;
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent dir="rtl">
        <DialogHeader>
          <DialogTitle>פעולות: {product.name_he}</DialogTitle>
          <DialogDescription>{row.traineeName}</DialogDescription>
        </DialogHeader>

        {!live && !canVoid && <p className="text-sm text-muted-foreground">המסלול הסתיים, ואין מה לשנות בו.</p>}
        {live && (
          <ActGroup title="שינוי">
            {openFreeze?.id && (
              <ActRow title="סיום ההקפאה" hint={`מוקפא מ-${formatDate(openFreeze.startsOn)}, בלי תאריך סיום`} onClick={() => setAct("thaw")} />
            )}
            <ActRow title="שינוי תוקף" hint="תאריך סיום חדש, עם סיבה" onClick={() => setAct("extend")} />
            {plan.sessions_total !== null && (
              <ActRow title="תיקון יתרה" hint="כמה אימונים נותרו, עם סיבה" onClick={() => setAct("adjust")} />
            )}
            {inQueue && !openFreeze && (
              <ActRow title="הקפאה רפואית" hint="התוקף נדחה בימי ההקפאה" onClick={() => setAct("freeze")} />
            )}
            {/* The dialog asks the server whether it can end today, and says why not. */}
            {inQueue && <ActRow title="סיום מוקדם" hint="המסלול הבא בתור יתחיל היום" onClick={() => setAct("early_end")} />}
          </ActGroup>
        )}
        {(live || canVoid) && (
          <ActGroup title="ביטול">
            {live && (
              <ActRow destructive title="ביטול עסקה" hint="המסלול מסתיים היום, עם חישוב החזר לפי מדיניות הביטול" onClick={() => setAct("cancel")} />
            )}
            {canVoid && (
              <ActRow destructive title="ביטול רישום" hint="רק למסלול שנרשם בטעות ועוד לא נוצל" onClick={() => setAct("void")} />
            )}
          </ActGroup>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ActGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="text-[13px] font-semibold text-muted-foreground">{title}</h3>
      <ul className="divide-y divide-forest/10">{children}</ul>
    </section>
  );
}

interface ActRowProps {
  title: string;
  /** What the act does, in one line. */
  hint: string;
  destructive?: boolean;
  onClick: () => void;
}

function ActRow({ title, hint, destructive = false, onClick }: ActRowProps) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="flex w-full items-center gap-3 rounded-lg py-2.5 text-start hover:bg-chip/60 focus-visible:outline-2 focus-visible:outline-ring"
      >
        <span className="min-w-0 flex-1">
          <span className={cn("block text-[14.5px] font-semibold", destructive && "text-destructive")}>{title}</span>
          <span className="block text-[13px] text-muted-foreground">{hint}</span>
        </span>
        <ChevronLeft className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </button>
    </li>
  );
}
