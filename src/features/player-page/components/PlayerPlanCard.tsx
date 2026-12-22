"use client";

import { useState, type ReactNode } from "react";
import { Snowflake } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PlanActionsDialog } from "@/features/plans/components/admin/PlanActionsDialog";
import { AgreementBadge } from "@/features/plans/components/staff/AgreementBadge";
import type { AdminPlanRow } from "@/features/plans/lib/actions/admin-plans";
import { cn } from "@/lib/utils";
import { shortDate, shortDateIn } from "@/lib/utils/iso-date";
import { israelToday } from "@/lib/utils/tasks";
import type { PlanStatus } from "@/types/plans";
import { MAX_CELLS, sessionCells, sessionLegend, type SessionCell } from "../lib/card-sessions";
import { PlayerCard, StateChip, type ChipTone } from "./PlayerCard";
import { OpenTabLink } from "./PlayerTabs";

const STATUS: Record<PlanStatus, { label: string; tone: ChipTone }> = {
  active: { label: "מסלול פעיל", tone: "done" },
  ending_soon: { label: "מסתיים בקרוב", tone: "attention" },
  expired: { label: "פג תוקף", tone: "danger" },
  cancelled: { label: "בוטל", tone: "neutral" },
};

interface PlayerPlanCardProps {
  /** Null when the trainee has no plan yet. */
  row: AdminPlanRow | null;
  /** Admin, or Branch manager of the plan's branch: the plan actions. */
  canManage: boolean;
  /** On the overview: how many plans the plans tab lists, for the link to it. */
  linkedPlans?: number;
}

/** The trainee's plan for staff: what is left of it, until when, and its papers. */
export function PlayerPlanCard({ row, canManage, linkedPlans = 0 }: PlayerPlanCardProps) {
  const [actionsOpen, setActionsOpen] = useState(false);
  if (!row) {
    return (
      <PlayerCard title="מסלול">
        <p className="text-sm text-muted-foreground">אין מסלול פעיל</p>
        {linkedPlans > 0 && (
          <div>
            <OpenTabLink tab="plans">כל המסלולים ({linkedPlans})</OpenTabLink>
          </div>
        )}
      </PlayerCard>
    );
  }

  const { shown, sessionsLeft } = row;
  const status = STATUS[row.status];
  // The headline counts the whole queue, as every staff screen does.
  const today = israelToday();
  // An online Plan runs outside the queue, so a Freeze there does not hold it.
  const frozen = row.plan.kind === "addon" ? null : row.queue.frozen;
  const inNextPlans = sessionsLeft === null ? 0 : sessionsLeft - (shown.sessionsLeft ?? 0);

  return (
    <PlayerCard
      title={row.product.name_he}
      end={
        sessionsLeft !== null && (
          <p className="flex shrink-0 items-baseline gap-1.5">
            <span className="font-[family-name:var(--font-bebas)] text-[44px] leading-[0.9]">{sessionsLeft}</span>
            <span className="text-sm text-muted-foreground">נותרו</span>
          </p>
        )
      }
    >
      <div>
        {frozen ? (
          <StateChip tone="attention">
            <Snowflake className="me-1 size-3.5" aria-hidden="true" />
            {frozen.endsOn === null
              ? `מוקפא מ-${shortDate(frozen.startsOn)}`
              : `מוקפא, ${shortDate(frozen.startsOn)} עד ${shortDateIn(frozen.endsOn, today)}`}
          </StateChip>
        ) : (
          <StateChip tone={status.tone}>{status.label}</StateChip>
        )}
      </div>
      {frozen && (
        <p className="text-sm text-muted-foreground">
          התוקף נדחה ביום על כל יום הקפאה, ואי אפשר להזמין אימונים עד שההקפאה מסתיימת.
        </p>
      )}
      <Sessions used={shown.used} booked={shown.booked} sessionsLeft={shown.sessionsLeft} headline={sessionsLeft} />
      {inNextPlans > 0 && (
        <p className="text-sm text-muted-foreground">כולל {inNextPlans} במסלולים הבאים בתור</p>
      )}
      <dl className="grid grid-cols-2 gap-3.5 pt-1 xl:grid-cols-4">
        <Fact label="תוקף">
          {shortDateIn(shown.startsOn, today)} עד {shortDateIn(shown.endsOn, today)}
        </Fact>
        {row.agreementId && (
          <Fact label="הסכם">
            {row.agreementSigned ? "נחתם" : <AgreementBadge agreementId={row.agreementId} signed={false} />}
          </Fact>
        )}
        {row.receivedByName && <Fact label='נרשם ע"י'>{row.receivedByName}</Fact>}
        {row.orderDocumentUrl && (
          <Fact label="קבלה">
            <a
              href={row.orderDocumentUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center underline decoration-forest/30 underline-offset-4 hover:decoration-forest lg:min-h-0"
            >
              חשבונית ב-Morning
            </a>
          </Fact>
        )}
      </dl>
      {(canManage || linkedPlans > 1) && (
        <div className="flex items-center gap-4 border-t border-forest/10 pt-3.5">
          {canManage && (
            <Button variant="outline" size="tap" className="lg:h-10" onClick={() => setActionsOpen(true)}>
              פעולות
            </Button>
          )}
          {linkedPlans > 1 && <OpenTabLink tab="plans">כל המסלולים ({linkedPlans})</OpenTabLink>}
        </div>
      )}
      {actionsOpen && <PlanActionsDialog row={row} onClose={() => setActionsOpen(false)} />}
    </PlayerCard>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[13px] text-muted-foreground">{label}</dt>
      <dd className="text-[14.5px] font-semibold">{children}</dd>
    </div>
  );
}

const CELL: Record<SessionCell, string> = {
  used: "bg-forest",
  booked:
    "border-2 border-forest bg-[repeating-linear-gradient(135deg,var(--color-forest)_0_3px,transparent_3px_7px)]",
  left: "border-2 border-forest/50 bg-card",
};

/** A Card's sessions drawn one by one; a large Card as a bar in proportion. */
function Sessions({
  headline,
  ...counts
}: {
  used: number;
  booked: number;
  sessionsLeft: number | null;
  /** The number the card leads with. */
  headline: number | null;
}) {
  const cells = sessionCells(counts);
  if (!cells || cells.length === 0) return null;
  const legend = sessionLegend(counts, headline);
  const segments: { kind: SessionCell; size: number }[] =
    cells.length <= MAX_CELLS
      ? cells.map((kind) => ({ kind, size: 1 }))
      : (["used", "booked", "left"] as const)
          .map((kind) => ({ kind, size: cells.filter((c) => c === kind).length }))
          .filter((segment) => segment.size > 0);
  return (
    <div className="space-y-2.5">
      <div aria-hidden="true" className={cn("flex", cells.length > 12 ? "gap-0.5 lg:gap-1" : "gap-[5px]")}>
        {segments.map(({ kind, size }, i) => (
          <span key={i} style={{ flexGrow: size }} className={cn("h-6 min-w-0 basis-0 rounded-[6px] lg:h-7", CELL[kind])} />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-muted-foreground">
        {legend.map(({ kind, text }) => (
          <li key={kind} className="flex items-center gap-1.5">
            <span aria-hidden="true" className={cn("size-3 rounded-[3px]", CELL[kind])} />
            {text}
          </li>
        ))}
      </ul>
    </div>
  );
}
