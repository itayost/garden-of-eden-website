import { Check, CircleHelp, Minus, X } from "lucide-react";
import { StateChip, type ChipTone } from "@/features/player-page/components/PlayerCard";
import { cn } from "@/lib/utils";
import { shortDate } from "@/lib/utils/iso-date";
import { israelClock, israelDateStr } from "@/lib/utils/israel-time";
import {
  hasLeftQueue,
  type DeliveryOverall,
  type DeliveryStatus,
  type MessageOutcome,
  type MessageState,
} from "../../lib/delivery-status";

/** The chip's short words; the panel says the longer headline. */
const CHIP_LABEL: Record<DeliveryOverall, string> = {
  waiting: "עוד לא נשלח",
  sent: "נשלח",
  partly: "נשלח חלקית",
  not_sent: "לא נשלח",
  unknown: "לא נרשם",
};

/** A report that did not go out only because nothing was needed reads quiet, not red. */
function toneOf(delivery: DeliveryStatus): ChipTone {
  if (delivery.overall === "sent") return "done";
  if (delivery.overall === "partly") return "attention";
  if (delivery.overall === "not_sent" && delivery.failed) return "danger";
  return "neutral";
}

interface ReportChipProps {
  status: string;
  delivery: DeliveryStatus | null;
  /** In a list: only what needs a look, since the filter already names the rest. */
  exceptionsOnly?: boolean;
}

/**
 * "מעוכב" while the report waits for a person, then whether it reached the
 * family: "נשלח", "נשלח חלקית", "לא נשלח". A waiting report has no chip.
 */
export function ReportChip({ status, delivery, exceptionsOnly = false }: ReportChipProps) {
  if (hasLeftQueue(delivery)) {
    if (exceptionsOnly && delivery.overall === "sent") return null;
    return <StateChip tone={toneOf(delivery)}>{CHIP_LABEL[delivery.overall]}</StateChip>;
  }
  if (status === "held") return <StateChip tone="attention">מעוכב</StateChip>;
  return status === "approved" && !exceptionsOnly ? <StateChip tone="done">אושר</StateChip> : null;
}

const MESSAGE_ICON: Record<MessageState, { icon: typeof Check; tone: string }> = {
  sent: { icon: Check, tone: "text-done-ink" },
  not_needed: { icon: Minus, tone: "text-muted-foreground" },
  failed: { icon: X, tone: "text-destructive" },
  unknown: { icon: CircleHelp, tone: "text-muted-foreground" },
};

const WHO: Record<MessageOutcome["who"], string> = { parent: "הורה", player: "שחקן" };

/** Whether the reader opened it, long for the panel and short for the list. */
const SEEN_WORDS: Record<MessageOutcome["who"], Record<"yes" | "no", { long: string; short: string }>> = {
  parent: { yes: { long: "ההורה פתח את הדוח", short: "פתח" }, no: { long: "ההורה עוד לא פתח", short: "לא פתח" } },
  player: { yes: { long: "השחקן קרא את הדוח", short: "קרא" }, no: { long: "השחקן עוד לא קרא", short: "לא קרא" } },
};

function seenWords(m: MessageOutcome) {
  return m.seen === null ? null : SEEN_WORDS[m.who][m.seen ? "yes" : "no"];
}

function MessageIcon({ state, className }: { state: MessageState; className?: string }) {
  const { icon: Icon, tone } = MESSAGE_ICON[state];
  return <Icon className={cn("shrink-0", tone, className)} aria-hidden="true" />;
}

/**
 * The list row's second line for a report that left the queue: each message
 * with its mark, whether it was opened, and why one did not go.
 */
export function DeliveryLine({ delivery }: { delivery: DeliveryStatus }) {
  const why = delivery.messages.find((m) => m.state === "failed" || m.state === "unknown");
  if (delivery.messages.length === 0) {
    return <span className="truncate text-[13px] text-muted-foreground">{delivery.detail ?? delivery.headline}</span>;
  }
  return (
    <span className="flex min-w-0 items-center gap-x-2.5 text-[13px] text-muted-foreground">
      {delivery.messages.map((m) => {
        const seen = seenWords(m);
        return (
          <span key={m.who} className="inline-flex shrink-0 items-center gap-0.5" title={m.text}>
            <MessageIcon state={m.state} className="size-3.5" />
            {WHO[m.who]}
            {seen && <span className={m.seen ? "text-done-ink" : undefined}>, {seen.short}</span>}
          </span>
        );
      })}
      {why && <span className="truncate">{why.text}</span>}
    </span>
  );
}

function sentAtText(sentAt: string): string {
  return `${shortDate(israelDateStr(sentAt))} בשעה ${israelClock(sentAt)}`;
}

/**
 * The reader's delivery lines, once the report was approved: when it went,
 * each WhatsApp message with its outcome, and whether it was opened. The chip
 * beside the name already says how it ended.
 */
export function DeliveryPanel({ delivery, sentAt }: { delivery: DeliveryStatus; sentAt: string | null }) {
  const sent = sentAt && delivery.messages.length > 0 ? sentAtText(sentAt) : null;
  return (
    <section aria-label="מצב שליחה" className="divide-y divide-forest/10 border-y border-forest/10 text-[15px]">
      {(delivery.detail || sent) && (
        <p className="py-2.5">{[sent && `יצא ב-${sent}`, delivery.detail].filter(Boolean).join(". ")}</p>
      )}
      {delivery.messages.map((m) => {
        const seen = seenWords(m);
        return (
          <p key={m.who} className="flex items-start gap-2 py-2.5">
            <MessageIcon state={m.state} className="mt-1 size-4" />
            <span className={cn(m.state === "failed" && "font-semibold")}>
              {m.text}
              {seen && <span className={m.seen ? "font-semibold text-done-ink" : "text-muted-foreground"}>. {seen.long}</span>}
            </span>
          </p>
        );
      })}
    </section>
  );
}
