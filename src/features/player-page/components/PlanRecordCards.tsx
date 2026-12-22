import { DiscountNote } from "@/features/plans/components/admin/DiscountNote";
import { shortDateYear } from "@/lib/utils/iso-date";
import { israelDateStr } from "@/lib/utils/israel-time";
import { loadPlanChanges, loadPlayerPayments } from "../lib/load-plan-records";
import { shekels } from "../lib/plan-records";
import { CARD_LINK_CLASS, PlayerCard } from "./PlayerCard";

interface PaymentsCardProps {
  traineeId: string;
  /** Null for an Admin, else the branches the caller manages. */
  branchIds: readonly string[] | null;
  /** Each order's Plan name, by order id. */
  planNames: Readonly<Record<string, string>>;
  className?: string;
}

/** What was paid for the trainee and what still waits. Admins and Branch managers only: the page decides. */
export async function PaymentsCard({ traineeId, branchIds, planNames, className }: PaymentsCardProps) {
  const payments = await loadPlayerPayments(traineeId, branchIds, planNames);
  if (payments === null) {
    return (
      <PlayerCard title="תשלומים" className={className}>
        <p className="text-sm text-destructive">לא הצלחנו לטעון את התשלומים. רעננו את הדף.</p>
      </PlayerCard>
    );
  }
  const { open, paid } = payments;
  return (
    <PlayerCard title="תשלומים" className={className}>
      {open.map((charge) => (
        <div
          key={charge.id}
          className="rounded-xl border border-attention-border bg-attention px-3.5 py-2.5 text-sm text-attention-ink"
        >
          <p className="font-bold">
            {shekels(charge.amountIls)}, {charge.what}
          </p>
          <p>
            {charge.when} · {charge.planName}
          </p>
        </div>
      ))}
      {paid.length === 0 ? (
        open.length === 0 && <p className="text-sm text-muted-foreground">עוד לא נרשם תשלום</p>
      ) : (
        <ul className="-my-3 divide-y divide-forest/10">
          {paid.map((payment) => (
            <li key={payment.id} className="flex items-start gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-[14.5px] font-semibold">
                  {payment.discount?.free
                    ? payment.how
                    : `${payment.amountIls === null ? "סכום לא ידוע" : shekels(payment.amountIls)}, ${payment.how}`}
                </p>
                <p className="text-[13px] text-muted-foreground">
                  {shortDateYear(payment.day)} · {payment.planName}
                </p>
                {payment.discount && <DiscountNote {...payment.discount} />}
                {payment.undone && <p className="text-[13px] font-semibold text-destructive">{payment.undone}</p>}
              </div>
              {payment.receiptUrl && (
                <a
                  href={payment.receiptUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={CARD_LINK_CLASS}
                  aria-label={`קבלה מ-${shortDateYear(payment.day)}`}
                >
                  קבלה
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </PlayerCard>
  );
}

interface PlanChangesCardProps {
  traineeId: string;
  /** Every Plan the trainee holds, with the name to say which one changed. */
  plans: readonly { id: string; name: string }[];
  className?: string;
}

/** Who changed the trainee's Plans after the sale, when and why. */
export async function PlanChangesCard({ traineeId, plans, className }: PlanChangesCardProps) {
  const changes = await loadPlanChanges(traineeId, plans.map((p) => p.id));
  const nameById = new Map(plans.map((p) => [p.id, p.name]));
  return (
    <PlayerCard title="שינויים במסלול" className={className}>
      {changes === null ? (
        <p className="text-sm text-destructive">לא הצלחנו לטעון את השינויים. רעננו את הדף.</p>
      ) : changes.length === 0 ? (
        <p className="text-sm text-muted-foreground">לא נעשו שינויים אחרי הרישום</p>
      ) : (
        <ul className="-my-3 divide-y divide-forest/10">
          {changes.map((change) => (
            <li key={change.id} className="py-3">
              <p className="text-[14.5px] font-semibold">{change.what}</p>
              {change.why && <p className="text-[13.5px] break-words">{change.why}</p>}
              <p className="text-[13px] text-muted-foreground">
                {[shortDateYear(israelDateStr(change.at)), change.by, plans.length > 1 ? nameById.get(change.planId) : null]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </li>
          ))}
        </ul>
      )}
    </PlayerCard>
  );
}
