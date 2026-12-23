"use client";

import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { shekels, type SaleAmounts } from "../../lib/sale-summary";
import { DuplicatePrompt } from "./DuplicatePrompt";

interface SaleBarProps extends SaleAmounts {
  /** When the plan starts, or what has to happen first. */
  when: string;
  /** The one action, in words. */
  action: string;
  onSubmit: () => void;
  /** Something is still missing. */
  blocked: boolean;
  pending: boolean;
  /** What happens with the receipt. */
  note?: ReactNode;
  /** The same sale was recorded minutes ago: asks before a second one. */
  duplicate: number | null;
  onConfirmDuplicate: () => void;
  onCancelDuplicate: () => void;
}

/** The foot of a payment sheet, always in sight: how much, from when, and the button. */
export function SaleBar({
  amount,
  list,
  when,
  action,
  onSubmit,
  blocked,
  pending,
  note,
  duplicate,
  onConfirmDuplicate,
  onCancelDuplicate,
}: SaleBarProps) {
  return (
    <div className="space-y-3 border-t border-forest/10 px-4 py-3.5 sm:px-6 sm:py-4">
      <div className="flex items-center justify-between gap-4" aria-live="polite">
        {amount === null ? (
          <p className="text-sm text-muted-foreground">עוד לא נבחר מסלול</p>
        ) : (
          <>
            <p className="flex shrink-0 items-baseline gap-2 tabular-nums">
              <span className="text-2xl font-extrabold">{shekels(amount)}</span>
              {list !== null && (
                <s className="text-muted-foreground">
                  <span className="sr-only">במקום </span>
                  {shekels(list)}
                </s>
              )}
            </p>
            <p className="text-end text-[13px] leading-snug text-muted-foreground">{when}</p>
          </>
        )}
      </div>
      {duplicate !== null ? (
        <DuplicatePrompt minutesAgo={duplicate} onConfirm={onConfirmDuplicate} onCancel={onCancelDuplicate} pending={pending} />
      ) : (
        <Button variant="brand" className="h-12 w-full rounded-xl text-base" onClick={onSubmit} disabled={pending || blocked}>
          {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
          {action}
        </Button>
      )}
      {note && <p className="text-center text-[13px] text-muted-foreground">{note}</p>}
    </div>
  );
}

export const morningNote = (configured: boolean) =>
  configured ? "חשבונית מס קבלה תופק אוטומטית ב-Morning" : "חשבונית תופק ידנית ב-Morning עד שהחיבור יוגדר";
