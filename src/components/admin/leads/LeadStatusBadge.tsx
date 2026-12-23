import { StateChip, type ChipTone } from "@/features/player-page/components/PlayerCard";
import { cn } from "@/lib/utils";
import { LEAD_STATUS_LABELS, type LeadStatus } from "@/types/leads";

/** Colour only for what waits for a call back and what was closed. */
const TONE: Partial<Record<LeadStatus, ChipTone>> = {
  callback: "attention",
  in_progress: "neutral",
  closed: "done",
};

export function LeadStatusBadge({ status }: { status: LeadStatus }) {
  const label = LEAD_STATUS_LABELS[status];
  const tone = TONE[status];
  if (tone) return <StateChip tone={tone}>{label}</StateChip>;
  // A new lead nobody handled yet stands out; one that is not relevant fades.
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center whitespace-nowrap rounded-full border bg-card px-2.5 text-xs font-bold",
        status === "new" ? "border-forest" : "border-forest/15 text-muted-foreground",
      )}
    >
      {label}
    </span>
  );
}
