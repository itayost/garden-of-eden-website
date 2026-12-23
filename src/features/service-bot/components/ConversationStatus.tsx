"use client";

import { cn } from "@/lib/utils";
import { STATE_LABELS, type ConversationState } from "../lib/inbox-rules";
import { waitingText } from "../lib/inbox-filter";
import { useClock } from "../lib/use-clock";

interface ConversationStatusProps {
  state: ConversationState;
  waitingSince: string | null;
  /** The page's clock when it was rendered. */
  now: Date;
  className?: string;
}

/** Who handles a conversation, in grey words; in colour only while it waits for staff, with how long. */
export function ConversationStatus({ state, waitingSince, now, className }: ConversationStatusProps) {
  const clock = useClock(now);
  if (waitingSince === null) return <span className={cn("text-muted-foreground", className)}>{STATE_LABELS[state]}</span>;
  return (
    <span className={cn("inline-flex items-center gap-1.5 font-bold text-attention-ink", className)}>
      <span className="size-2 shrink-0 rounded-full bg-attention-ink" aria-hidden="true" />
      {waitingText(waitingSince, clock)}
    </span>
  );
}
