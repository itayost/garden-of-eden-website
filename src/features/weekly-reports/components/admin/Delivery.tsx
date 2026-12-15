import { Check, CircleHelp, Clock, Minus, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { shortDate } from "@/lib/utils/iso-date";
import { israelClock, israelDateStr } from "@/lib/utils/israel-time";
import type { DeliveryOverall, DeliveryStatus, MessageOutcome, MessageState } from "../../lib/delivery-status";

const CHIP_LABEL: Record<DeliveryOverall, string> = {
  waiting: "עוד לא נשלח",
  sent: "נשלח",
  partly: "נשלח חלקית",
  not_sent: "לא נשלח",
  unknown: "לא נרשם",
};

function chipTone(delivery: DeliveryStatus): string {
  if (delivery.overall === "sent") return "border-transparent bg-success text-success-foreground";
  if (delivery.overall === "partly") return "border-transparent bg-warning/20 text-warning-emphasis";
  if (delivery.overall === "waiting") return "border-transparent bg-muted text-muted-foreground";
  return delivery.failed
    ? "border-transparent bg-destructive/15 text-destructive"
    : "border-transparent bg-muted text-muted-foreground";
}

/** "נשלח", "נשלח חלקית", "לא נשלח": the row's chip once the report left the queue. */
export function DeliveryChip({ delivery, className }: { delivery: DeliveryStatus; className?: string }) {
  return (
    <Badge variant="outline" className={cn(chipTone(delivery), className)}>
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

function MessageIcon({ state, className }: { state: MessageState; className?: string }) {
  const { icon: Icon, tone } = MESSAGE_ICON[state];
  return <Icon className={cn("shrink-0", tone, className)} aria-hidden="true" />;
}

/**
 * The list row's second line for a report that left the queue: each message
 * with its mark, who opened it, and why one did not go.
 */
export function DeliveryLine({ delivery }: { delivery: DeliveryStatus }) {
  const why = delivery.messages.find((m) => m.state === "failed" || m.state === "unknown");
  if (delivery.messages.length === 0) {
    return <p className="truncate text-xs text-muted-foreground">{delivery.detail ?? delivery.headline}</p>;
  }
  return (
    <p className="flex min-w-0 items-center gap-x-2.5 text-xs text-muted-foreground">
      {delivery.messages.map((m) => (
        <span key={m.who} className="inline-flex shrink-0 items-center gap-0.5" title={m.text}>
          <MessageIcon state={m.state} className="size-3.5" />
          {WHO[m.who]}
          {m.openedShort && (
            <span className={m.opened ? "text-success" : undefined}>, {m.openedShort}</span>
          )}
        </span>
      ))}
      {why && <span className="truncate">{why.text}</span>}
    </p>
  );
}

const PANEL_TONE: Record<DeliveryOverall, string> = {
  waiting: "border-border bg-muted/40",
  sent: "border-success/30 bg-success/10",
  partly: "border-warning/40 bg-warning/10",
  not_sent: "border-destructive/30 bg-destructive/10",
  unknown: "border-border bg-muted/40",
};

function sentAtText(sentAt: string): string {
  return `${shortDate(israelDateStr(sentAt))} בשעה ${israelClock(sentAt)}`;
}

/**
 * The reader's delivery box: whether the report reached the family, when,
 * each WhatsApp message with its outcome, and who opened it.
 */
export function DeliveryPanel({ delivery, sentAt }: { delivery: DeliveryStatus; sentAt: string | null }) {
  const tone = delivery.overall === "not_sent" && !delivery.failed ? PANEL_TONE.waiting : PANEL_TONE[delivery.overall];
  const HeadIcon =
    delivery.overall === "waiting" ? Clock : delivery.overall === "sent" || delivery.overall === "partly" ? Check : X;
  return (
    <section aria-label="מצב שליחה" className={cn("space-y-1.5 rounded-lg border px-3 py-2.5 text-sm", tone)}>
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
          {delivery.messages.map((m) => (
            <li key={m.who} className="flex items-start gap-1.5 text-xs">
              <MessageIcon state={m.state} className="mt-px size-3.5" />
              <span>
                {m.text}
                {m.openedText && (
                  <span className={cn("font-semibold", m.opened ? "text-success" : "text-muted-foreground")}>
                    {" "}
                    · {m.openedText}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
