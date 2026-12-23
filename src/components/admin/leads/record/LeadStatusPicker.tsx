"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { updateLeadStatusAction } from "@/lib/actions/admin-leads";
import { cn } from "@/lib/utils";
import { LEAD_STATUS_LABELS, type Lead, type LeadStatus } from "@/types/leads";

/** "closed" is left out: only the close-deal dialog sets it, with the amount. */
const PICKABLE: readonly LeadStatus[] = ["new", "callback", "in_progress", "disqualified"];

/** Moves the lead on with one tap; a closed one shows its deal instead. */
export function LeadStatusPicker({ lead, onChanged }: { lead: Lead; onChanged: () => Promise<void> }) {
  const [saving, setSaving] = useState<LeadStatus | null>(null);

  if (lead.status === "closed") return <ClosedDeal lead={lead} />;

  const pick = async (status: LeadStatus) => {
    setSaving(status);
    try {
      const result = await updateLeadStatusAction(lead.id, status);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success(`הסטטוס עודכן ל${LEAD_STATUS_LABELS[status]}`);
      await onChanged();
    } catch {
      toast.error("שגיאה בעדכון סטטוס");
    } finally {
      setSaving(null);
    }
  };

  return (
    <div role="group" aria-labelledby="lead-status-label" className="space-y-2">
      <h3 id="lead-status-label" className="text-[15px] font-bold">
        שינוי סטטוס מהיר
      </h3>
      <div className="flex gap-1.5">
        {PICKABLE.map((status) => {
          const picked = lead.status === status;
          return (
            <button
              key={status}
              type="button"
              aria-pressed={picked}
              disabled={saving !== null || picked}
              onClick={() => void pick(status)}
              className={cn(
                "inline-flex h-11 flex-auto items-center justify-center whitespace-nowrap rounded-xl px-2.5 text-sm outline-none ring-inset transition-colors focus-visible:ring-[3px] focus-visible:ring-ring lg:h-10",
                picked ? "bg-chip font-bold ring-2 ring-forest" : "bg-card font-medium ring-1 ring-forest/15 hover:bg-chip/50",
              )}
            >
              {saving === status ? (
                <Loader2 className="size-4 animate-spin" aria-label="שומר" />
              ) : (
                LEAD_STATUS_LABELS[status]
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ClosedDeal({ lead }: { lead: Lead }) {
  const shekels = (amount: number) => `₪${amount.toLocaleString("en-US")}`;
  return (
    <div className="rounded-xl bg-done px-4 py-3 text-done-ink">
      <p className="text-sm font-bold">עסקה סגורה</p>
      {lead.total_payment !== null && (
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-display text-3xl leading-tight tabular-nums">{shekels(lead.total_payment)}</span>
          {lead.payment !== null && lead.months !== null && (
            <span className="text-sm">
              {shekels(lead.payment)} לחודש, {lead.months === 1 ? "חודש אחד" : `${lead.months} חודשים`}
            </span>
          )}
        </p>
      )}
    </div>
  );
}
