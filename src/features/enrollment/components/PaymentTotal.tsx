import type { ReactNode } from "react";
import { formatIls } from "@/lib/utils/money";
import { JoinCard, SummaryList } from "./ui/JoinCard";

interface PaymentTotalProps {
  amount: number;
  /** Already charged: the amount is no longer something to pay. */
  charged?: boolean;
  planName: string;
  childName: string;
  parentName: string;
  /** A line under the details. */
  children?: ReactNode;
}

/** The amount first, then what it is for. */
export function PaymentTotal({ amount, charged = false, planName, childName, parentName, children }: PaymentTotalProps) {
  return (
    <JoinCard className="gap-3.5">
      <p className="flex items-baseline justify-between gap-4 border-b border-forest/12 pb-3">
        <span className="text-muted-foreground">{charged ? "סכום" : "לתשלום"}</span>
        <span className="text-[34px] font-extrabold leading-tight">{formatIls(amount)}</span>
      </p>
      <SummaryList
        items={[
          { label: "מסלול", value: planName },
          { label: "חניך/ה", value: childName },
          { label: "משלם/ת", value: parentName },
        ]}
      />
      {children && <p className="text-[13.5px] text-muted-foreground">{children}</p>}
    </JoinCard>
  );
}
