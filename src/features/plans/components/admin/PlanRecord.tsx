"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Banknote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CARD_LINK_CLASS, StateChip } from "@/features/player-page/components/PlayerCard";
import { SessionsBar } from "@/features/player-page/components/SessionsBar";
import { shortDateIn, shortDateYear } from "@/lib/utils/iso-date";
import { planActs, type PlanActKey } from "../../lib/plan-acts";
import { nextPlanText, planMarks, type PlanListRow } from "../../lib/plan-list";
import { AgreementBadge } from "../staff/AgreementBadge";
import { PlanActDialog, PlanActList } from "./PlanActs";
import { Parent } from "./PlansList";

/** One trainee's plan beside the list: what is left, its papers and what a manager may do with it. */
export function PlanRecord({ row, today, onPay }: { row: PlanListRow; today: string; onPay: () => void }) {
  const [act, setAct] = useState<PlanActKey | null>(null);
  const { shown, frozen } = row;
  // The agreement has its own line below.
  const marks = planMarks({ ...row, agreementId: null });
  const next = nextPlanText(row, today);
  const acts = row.managed ? planActs(row) : [];

  return (
    <Card className="gap-4 p-4 lg:p-5">
      <div>
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-xl font-bold leading-snug">{row.traineeName}</h2>
          <Link href={`/admin/users/${row.profileId}?tab=plans`} className={`${CARD_LINK_CLASS} shrink-0`}>
            לדף המתאמן
          </Link>
        </div>
        <Parent row={row} />
      </div>
      <Button size="tap" className="w-full font-bold max-lg:bg-brand-lime max-lg:text-forest max-lg:hover:bg-brand-lime-hover" onClick={onPay}>
        <Banknote aria-hidden="true" />
        רישום תשלום
      </Button>

      <section className="space-y-2.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-bold leading-snug">{row.product.name_he}</h3>
            <p className="text-[13.5px] tabular-nums text-muted-foreground">
              {shortDateIn(shown.startsOn, today)} עד {shortDateYear(shown.endsOn)}
            </p>
          </div>
          {shown.sessionsLeft !== null && (
            <p className="flex shrink-0 items-baseline gap-1.5">
              <span className="font-[family-name:var(--font-bebas)] text-[40px] leading-[0.9]">{shown.sessionsLeft}</span>
              <span className="text-[13px] text-muted-foreground">נותרו</span>
            </p>
          )}
        </div>
        {marks.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {marks.map(({ text, tone }) => (
              <StateChip key={text} tone={tone}>
                {text}
              </StateChip>
            ))}
          </div>
        )}
        {frozen && (
          <p className="text-[13.5px] text-muted-foreground">
            {frozen.endsOn === null
              ? `הוקפא ב-${shortDateYear(frozen.startsOn)}, בלי תאריך סיום. התוקף נדחה כל יום שההקפאה נמשכת.`
              : `מוקפא מ-${shortDateIn(frozen.startsOn, today)} עד ${shortDateYear(frozen.endsOn)}. התוקף נדחה בימי ההקפאה.`}
          </p>
        )}
        <SessionsBar used={shown.used} booked={shown.booked} sessionsLeft={shown.sessionsLeft} headline={shown.sessionsLeft} />
        {next && <p className="rounded-xl bg-chip px-3.5 py-2.5 text-[13.5px]">{next}</p>}
      </section>

      <dl className="divide-y divide-forest/10 text-[14.5px]">
        {row.agreementId && (
          <Fact label="הסכם">
            {row.agreementSigned ? "נחתם" : <AgreementBadge agreementId={row.agreementId} signed={false} short />}
          </Fact>
        )}
        <Fact label="נרשם">{recordedBy(row)}</Fact>
        {row.plan.note && <Fact label="הערה">{row.plan.note}</Fact>}
        {row.orderDocumentUrl && (
          <Fact label="חשבונית">
            <a href={row.orderDocumentUrl} target="_blank" rel="noreferrer" className={CARD_LINK_CLASS}>
              פתיחה ב-Morning
            </a>
          </Fact>
        )}
      </dl>

      {acts.length > 0 && (
        <section>
          <h3 className="pb-1 font-bold">פעולות במסלול</h3>
          <PlanActList acts={acts} onPick={setAct} />
        </section>
      )}
      {act && <PlanActDialog act={act} row={row} onClose={() => setAct(null)} />}
    </Card>
  );
}

function recordedBy({ plan, receivedByName }: PlanListRow): string {
  if (plan.source !== "manual") return "אונליין";
  return receivedByName ? `ידני · ${receivedByName}` : "ידני";
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-4 py-1.5">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-end font-semibold">{children}</dd>
    </div>
  );
}
