"use client";

import { normalizePhoneIL } from "@/lib/validations/common";
import { CallLink } from "./CallLink";
import { RetentionCallButton } from "./RetentionCallButton";

interface RetentionCallCellProps {
  readonly reportMonth: string;
  readonly phone: string | null;
  readonly traineeName: string;
  /** Called after a call is documented. */
  readonly onSaved?: () => void;
}

/** A row's call: the dialer, then the call's documentation. */
export function RetentionCallCell({ reportMonth, phone, traineeName, onSaved }: RetentionCallCellProps) {
  const e164 = normalizePhoneIL(phone);
  if (!e164) return <span className="text-sm text-muted-foreground">אין טלפון</span>;

  return (
    <div className="flex items-center gap-1.5">
      <CallLink
        variant="icon"
        target={{ kind: "retention", reportMonth, phone: e164 }}
        phone={e164}
        contactName={traineeName}
        className="xl:size-10"
      />
      <RetentionCallButton reportMonth={reportMonth} phone={e164} traineeName={traineeName} onSaved={onSaved} />
    </div>
  );
}
