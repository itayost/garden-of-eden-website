import { Ticket } from "lucide-react";
import { HomeCard, HomeCardHeading } from "@/components/dashboard/home-card";
import { REQUEST_LABELS } from "../lib/request-labels";
import { PurchaseRequestButton } from "./PurchaseRequestButton";

/** For a trainee of a selling branch with no Plan: ask the parent to buy one. */
export function BuyPlanCard() {
  return (
    <HomeCard>
      <HomeCardHeading
        icon={Ticket}
        title="המסלול שלי"
        subtitle="אין לך מסלול פעיל. ההורה יקבל קישור לבחור מסלול ולשלם."
      />
      <div className="self-start">
        <PurchaseRequestButton label={REQUEST_LABELS.buy} />
      </div>
    </HomeCard>
  );
}
