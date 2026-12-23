"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { issueInvoiceAction, retryFulfillmentAction } from "../../lib/actions/admin-orders";
import { reconcileChargingOrderAction } from "../../lib/actions/admin-orders-reconcile";

/** What staff can do about an order, each telling how it went and re-reading the list. */
export function useOrderActions(orderId: string) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const retry = () =>
    startTransition(async () => {
      const result = await retryFulfillmentAction(orderId);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success("ההזמנה הושלמה");
      router.refresh();
    });

  const issueInvoice = () =>
    startTransition(async () => {
      const result = await issueInvoiceAction(orderId);
      if ("error" in result) {
        toast.error(result.error);
        // The reason is on the order now.
        router.refresh();
        return;
      }
      toast.success("החשבונית הופקה");
      router.refresh();
    });

  const reconcile = () =>
    startTransition(async () => {
      const result = await reconcileChargingOrderAction(orderId);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      if (result.outcome === "not_found") toast.info("לא נמצא חיוב בפלאקארד להזמנה הזו");
      else if (result.outcome === "refund_flagged")
        toast.warning("החיוב נמצא, אבל קישור אחר של החניך כבר שולם. ההזמנה סומנה להחזר בפלאקארד");
      else if (result.outcome === "released") toast.success("לא נמצא חיוב. ההזמנה חזרה לתשלום");
      else if (result.note) toast.warning(result.note);
      else toast.success("החיוב נמצא וההזמנה הושלמה");
      router.refresh();
    });

  return { pending, retry, issueInvoice, reconcile };
}
