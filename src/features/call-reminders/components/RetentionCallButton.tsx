"use client";

import { useState } from "react";
import { NotebookPen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { normalizePhoneIL } from "@/lib/validations/common";
import { RetentionCallDialog } from "./RetentionCallDialog";

interface RetentionCallButtonProps {
  readonly reportMonth: string;
  /** The phone the customer's calls are kept under; nothing shows when it is not a phone. */
  readonly phone: string | null;
  readonly traineeName: string;
  /** Called after a call is documented. */
  readonly onSaved?: () => void;
  readonly className?: string;
}

/** "תיעוד שיחה": opens the customer's calls and documents a new one. */
export function RetentionCallButton({ reportMonth, phone, traineeName, onSaved, className }: RetentionCallButtonProps) {
  const [open, setOpen] = useState(false);
  const e164 = normalizePhoneIL(phone);
  if (!e164) return null;

  return (
    <>
      <Button
        type="button"
        variant="outline"
        className={cn("h-11 rounded-xl px-3 font-bold xl:h-10", className)}
        onClick={() => setOpen(true)}
        aria-label={`תיעוד שיחה עם ${traineeName}`}
      >
        <NotebookPen className="xl:hidden" aria-hidden="true" />
        תיעוד שיחה
      </Button>
      <RetentionCallDialog
        open={open}
        onOpenChange={setOpen}
        reportMonth={reportMonth}
        phone={e164}
        traineeName={traineeName}
        onSaved={onSaved}
      />
    </>
  );
}
