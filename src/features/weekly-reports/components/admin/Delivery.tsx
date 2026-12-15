import { Check, CircleHelp, Clock, Minus, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
import { StatusChip } from "./StatusChip";

/** The chip's short words; the panel says the longer headline. */
const CHIP_LABEL: Record<DeliveryOverall, string> = {
  waiting: "עוד לא נשלח",
  sent: "נשלח",
  partly: "נשלח חלקית",
  not_sent: "לא נשלח",
  unknown: "לא נרשם",
};

type Tone = "quiet" | "success" | "warning" | "danger";

/** A row that did not go out only because nothing was needed reads quiet, not red. */
function toneOf(delivery: DeliveryStatus): Tone {
  if (delivery.overall === "sent") return "success";
  if (delivery.overall === "partly") return "warning";
  if (delivery.overall === "not_sent" && delivery.failed) return "danger";
  return "quiet";
}

const CHIP_TONE: Record<Tone, string> = {
  quiet: "border-transparent bg-muted text-muted-foreground",
  success: "border-transparent bg-success text-success-foreground",
  warning: "border-transparent bg-warning/20 text-warning-emphasis",
  danger: "border-transparent bg-destructive/15 text-destructive",
};

const PANEL_TONE: Record<Tone, string> = {
  quiet: "border-border bg-muted/40",
  success: "border-success/30 bg-success/10",
  warning: "border-warning/40 bg-warning/10",
  danger: "border-destructive/30 bg-destructive/10",
};

const HEAD_ICON: Record<DeliveryOverall, typeof Check> = {
  waiting: Clock,
  sent: Check,
  partly: Check,
  not_sent: X,
  unknown: CircleHelp,
};

/**
 * The status chip until the report leaves the queue, then whether it reached
 * the family: "נשלח", "נשלח חלקית", "לא נשלח".
 */
export function ReportChip({
  status,
  delivery,
  className,
}: {
  status: string;
  delivery: DeliveryStatus | null;
  className?: string;
}) {
  if (!hasLeftQueue(delivery)) return <StatusChip status={status} className={className} />;
  return (
    <Badge variant="outline" className={cn(CHIP_TONE[toneOf(delivery)], className)}>
      {CHIP_LABEL[delivery.overall]}
    </Badge>
  );
}

const MESSAGE_ICON: Record<MessageState, { icon: typeof Check; tone: string }> = {
  sent: { icon: Check, tone: "text-success" },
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
    return <p className="truncate text-xs text-muted-foreground">{delivery.detail ?? delivery.headline}</p>;
  }
  return (
    <p className="flex min-w-0 items-center gap-x-2.5 text-xs text-muted-foreground">
      {delivery.messages.map((m) => {
        const seen = seenWords(m);
        return (
          <span key={m.who} className="inline-flex shrink-0 items-center gap-0.5" title={m.text}>
            <MessageIcon state={m.state} className="size-3.5" />
            {WHO[m.who]}
            {seen && <span className={m.seen ? "text-success" : undefined}>, {seen.short}</span>}
          </span>
        );
      })}
      {why && <span className="truncate">{why.text}</span>}
    </p>
  );
}

function sentAtText(sentAt: string): string {
  return `${shortDate(israelDateStr(sentAt))} בשעה ${israelClock(sentAt)}`;
}

/**
 * The reader's delivery box: whether the report reached the family, when,
 * each WhatsApp message with its outcome, and whether it was opened.
 */
export function DeliveryPanel({ delivery, sentAt }: { delivery: DeliveryStatus; sentAt: string | null }) {
  const HeadIcon = HEAD_ICON[delivery.overall];
  return (
    <section
      aria-label="מצב שליחה"
      className={cn("space-y-1.5 rounded-lg border px-3 py-2.5 text-sm", PANEL_TONE[toneOf(delivery)])}
    >
      <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
        <HeadIcon className="size-4 shrink-0" aria-hidden="true" />
        <span className="font-bold">{delivery.headline}</span>
        {sentAt && delivery.messages.length > 0 && (
          <span className="text-xs text-muted-foreground">{sentAtText(sentAt)}</span>
        )}
      </p>
      {delivery.detail && <p className="text-xs text-muted-foreground">{delivery.detail}</p>}
      {delivery.messages.length > 0 && (
        <ul className="space-y-1">
          {delivery.messages.map((m) => {
            const seen = seenWords(m);
            return (
              <li key={m.who} className="flex items-start gap-1.5 text-xs">
                <MessageIcon state={m.state} className="mt-px size-3.5" />
                <span>
                  {m.text}
                  {seen && (
                    <span className={cn("font-semibold", m.seen ? "text-success" : "text-muted-foreground")}>
                      {" "}
                      · {seen.long}
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
