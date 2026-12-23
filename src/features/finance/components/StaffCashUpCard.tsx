import { formatIls } from "@/lib/utils/money";
import { INCOME_METHOD_LABEL } from "../lib/format";
import type { StaffCashUp } from "../lib/income";
import { Money } from "./Money";

/** What each staff member should account for, and how it came in. */
export function StaffCashUpCard({ staff }: { staff: readonly StaffCashUp[] }) {
  return (
    <section className="rounded-2xl border border-forest/10 bg-card p-4 lg:p-5">
      <h2 className="text-[17px] font-bold">קופה לפי איש צוות</h2>
      {staff.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">אף איש צוות לא גבה כסף בטווח</p>
      ) : (
        <ul className="mt-1 divide-y divide-forest/10">
          {staff.map((s) => (
            <li key={s.staff.id} className="space-y-0.5 py-3 text-sm last:pb-0">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[15px] font-bold">{s.staff.name}</span>
                <span className="shrink-0 text-[13px] text-muted-foreground">
                  בידיים <Money amount={s.inHand} className="text-lg font-bold text-foreground" />
                </span>
              </div>
              <p className="text-muted-foreground">{collectedLine(s)}</p>
              {s.linksSent.length > 0 && (
                <p>
                  {s.linksSent.length === 1 ? "קישור אשראי" : "קישורי אשראי"}:{" "}
                  {s.linksSent.map((l) => `${l.childName} ${formatIls(l.amountIls)}`).join(", ")}, לא עבר בידיים
                </p>
              )}
              {s.cashRefundsOut > 0 && (
                <p className="font-semibold text-destructive">
                  שילם החזר במזומן <Money amount={s.cashRefundsOut} />, ירד מהקופה
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const collectedLine = (s: StaffCashUp): string =>
  [
    s.cash > 0 && `${INCOME_METHOD_LABEL.cash} ${formatIls(s.cash)}`,
    s.bit > 0 && `${INCOME_METHOD_LABEL.bit} ${formatIls(s.bit)}`,
    s.transfer > 0 && `${INCOME_METHOD_LABEL.transfer} ${formatIls(s.transfer)}`,
    s.check > 0 && `${INCOME_METHOD_LABEL.check} ${formatIls(s.check)}`,
    s.freeGiven > 0 && `${s.freeGiven} ללא תשלום`,
  ]
    .filter(Boolean)
    .join(" · ");
