import { CalendarClock, Ticket } from "lucide-react";
import { HomeCard, HomeCardHeading } from "@/components/dashboard/home-card";
import { shortDate } from "@/lib/utils/iso-date";
import type { PlanQueueView } from "../lib/queries";
import { PlanStatusBadge } from "./PlanStatusBadge";
import { REQUEST_LABELS } from "../lib/request-labels";
import { PurchaseRequestButton } from "./PurchaseRequestButton";

interface MyPlanCardProps {
  planQueue: PlanQueueView;
  /** The parent can be sent the purchase link (canAskParentToBuy). */
  canAskParent: boolean;
}

/**
 * The trainee's plan at a glance. An expired plan turns the card into the
 * banner; nothing is blocked. Renewing sends the parent the purchase link.
 */
export function MyPlanCard({ planQueue, canAskParent }: MyPlanCardProps) {
  const { queue, product, sessionsLeft, status, endsOn } = planQueue;
  const expired = status === "expired";
  const next = queue.current ? queue.queued[0] : undefined;
  // Ended, cancelled or about to end: renewing is the next step.
  const over = expired || status === "cancelled";
  const urgent = over || status === "ending_soon";

  return (
    <HomeCard tone={expired ? "danger" : "default"}>
      <HomeCardHeading
        icon={Ticket}
        tone={expired ? "danger" : "default"}
        title="המסלול שלי"
        subtitle={<span className="font-medium text-forest">{product.name_he}</span>}
        end={<PlanStatusBadge status={status} className="shrink-0" />}
      />
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
        {sessionsLeft !== null && (
          <span className="flex items-center gap-1">
            <Ticket className="size-4" aria-hidden="true" />
            נותרו {sessionsLeft} אימונים
          </span>
        )}
        <span className="flex items-center gap-1">
          <CalendarClock className="size-4" aria-hidden="true" />
          {expired ? "הסתיים ב-" : "בתוקף עד "}
          {shortDate(endsOn)}
        </span>
      </div>
      {next && (
        <p className="text-sm text-muted-foreground">
          {next.plan.product?.name_he ?? "המסלול הבא"} ממתין ויתחיל ב-{shortDate(next.startsOn)}
        </p>
      )}
      {expired && (
        <p className="text-sm text-destructive">
          {canAskParent ? "המסלול הסתיים. ההורה יקבל קישור לחידוש בלחיצה." : "המסלול הסתיים."}
        </p>
      )}
      {canAskParent && (
        <div className="self-start">
          <PurchaseRequestButton label={over ? REQUEST_LABELS.renew : REQUEST_LABELS.renewEarly} primary={urgent} />
        </div>
      )}
    </HomeCard>
  );
}
