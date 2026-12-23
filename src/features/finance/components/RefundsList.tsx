import { LIST_EMPTY_CLASS } from "@/components/admin/lists/list-styles";
import { StateChip } from "@/features/player-page/components/PlayerCard";
import { israelDateStr } from "@/lib/utils/israel-time";
import type { RefundMethod } from "@/lib/validations/plans-admin";
import { shortDay, timeOf } from "../lib/format";
import type { IncomeRefund } from "../lib/income";
import { Money } from "./Money";

const REFUND_METHOD_LABEL: Record<RefundMethod, string> = {
  card: "אשראי",
  cash: "מזומן",
  transfer: "העברה",
  bit: "ביט",
  check: "צ׳ק",
  arbox: "Arbox",
  none: "ללא",
};
const REFUND_KIND_LABEL = { void: "ביטול רישום", cancellation: "ביטול מסלול" } as const;

/** Every refund of the range, on the day it was paid out; a missing credit note stands out. */
export function RefundsList({ refunds, multiDay }: { refunds: readonly IncomeRefund[]; multiDay: boolean }) {
  if (refunds.length === 0) return <p className={LIST_EMPTY_CLASS}>לא נרשם החזר בטווח הזה</p>;
  return (
    <ul className="divide-y divide-forest/10 lg:border-t lg:border-forest/10">
      {refunds.map((r) => (
        <li
          key={r.id}
          className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3 text-sm lg:grid-cols-[6.5rem_minmax(0,1fr)_6rem_9rem_7rem]"
        >
          <span className="tabular-nums text-muted-foreground max-lg:order-3">
            {multiDay && `${shortDay(r.day)} `}
            {timeOf(r.createdAt)}
            <span className="lg:hidden"> · {paidOutBy(r)}</span>
          </span>
          <div className="min-w-0 max-lg:order-1">
            <p className="text-[15px] font-bold">{r.childName}</p>
            <p className="text-[13px] text-muted-foreground">
              {r.planName} · {REFUND_KIND_LABEL[r.kind]} ·{" "}
              {r.salePaidAt ? `נמכר ${shortDay(israelDateStr(r.salePaidAt))}` : "ללא הזמנה"}
            </p>
          </div>
          <Money amount={-r.amountIls} className="text-[15px] font-bold text-destructive max-lg:order-2" />
          <span className="max-lg:hidden">{paidOutBy(r)}</span>
          <span className="max-lg:order-4 max-lg:justify-self-end">
            <CreditNote refund={r} />
          </span>
        </li>
      ))}
    </ul>
  );
}

const paidOutBy = (r: IncomeRefund) => `${REFUND_METHOD_LABEL[r.method]} · ${r.createdBy.name}`;

function CreditNote({ refund }: { refund: IncomeRefund }) {
  if (refund.creditNoteNumber) return <span className="tabular-nums">זיכוי {refund.creditNoteNumber}</span>;
  if (refund.amountIls > 0) return <StateChip tone="attention">חסר זיכוי</StateChip>;
  return <span className="text-muted-foreground">ללא זיכוי</span>;
}
