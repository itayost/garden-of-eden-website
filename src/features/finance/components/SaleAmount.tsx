import { StateChip } from "@/features/player-page/components/PlayerCard";
import { cn } from "@/lib/utils";
import type { IncomePayment } from "../lib/income";
import { Money } from "./Money";

/** A sale's amount, struck through with a chip when it was voided or refunded. */
export function SaleAmount({ amount, status }: { amount: number; status: IncomePayment["status"] }) {
  const undone = status === "voided" || status === "refunded";
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
      <Money
        amount={amount}
        className={cn("text-[15px] font-bold", undone && "font-semibold text-muted-foreground line-through")}
      />
      {status === "voided" && <StateChip tone="danger">בוטל</StateChip>}
      {status === "refunded" && <StateChip>הוחזר</StateChip>}
    </span>
  );
}

/** What a discounted sale was worth, and why it was sold for less. */
export function DiscountLine({ payment }: { payment: IncomePayment }) {
  if (payment.listPriceIls === null) return null;
  return (
    <span className="block text-[13px] text-muted-foreground">
      <Money amount={payment.listPriceIls} className="line-through" /> · {payment.discountReason}
    </span>
  );
}
