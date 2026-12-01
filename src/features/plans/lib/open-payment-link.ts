import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { typedFrom } from "@/lib/supabase/helpers";
import { israelToday } from "@/lib/utils/tasks";
import { sendPaymentLink } from "@/lib/whatsapp/plan-templates";
import { orderPlanName, type ManualCardTerms } from "@/lib/plans/manual-card";
import type { Discount } from "@/lib/plans/discount";
import { agreementLink } from "@/features/enrollment/lib/notify";
import { staffPayPath } from "@/lib/plans/payment-link";
import { PAYMENT_METHOD_LABELS_HE, type PlanProduct } from "@/types/plans";
import { insertUnsignedAgreement, type UnsignedAgreementInput } from "./unsigned-agreement";
import { revalidateStaffSurfaces } from "./revalidate-staff";
import { staffOrderColumns } from "./staff-order";
import { SUPERSEDED_NOTE } from "@/lib/payments/page-settlement";

export interface PaymentLinkResult {
  ok: true;
  orderId: string;
  /** The parent's link: the agreement to sign, then the card page. */
  url: string;
  whatsapp: { sentTo: string | null; error: string | null; skipped: boolean };
  /**
   * Staff card entry only: the staff card page the Admin opens now to type
   * the card. The parent gets nothing until the charge goes through.
   */
  payUrl: string | null;
}

export interface OpenPaymentLinkInput {
  product: PlanProduct;
  profileId: string;
  /** E.164; the child's WhatsApp, which is the login. */
  loginPhone: string;
  child: UnsignedAgreementInput["child"];
  parent: UnsignedAgreementInput["parent"];
  health: UnsignedAgreementInput["health"];
  sendWhatsApp: boolean;
  /** Already allowed by the action; null at list price. */
  discount: Discount | null;
  /** Already allowed by the action; null for a catalog sale. */
  manualCard: ManualCardTerms | null;
  /**
   * Already allowed by the action (an Admin, STAFF_CARD_ENTRY on, the
   * parent's spoken agreement): the Admin types the card now instead of the
   * parent paying from a link. No WhatsApp now; the parent signs afterwards
   * from the confirmation, as after a cash payment.
   */
  cardEntry: boolean;
  actor: { id: string; name: string | null };
}

/**
 * A Payment link: a pending card order at a fixed amount, with an agreement
 * for the parent to sign before the card page. It becomes a sale only when
 * the charge completes; unpaid, it stays open until it is paid or a newer
 * link for the child closes it. With cardEntry the same order is paid by an
 * Admin typing the card on the staff card page, and the agreement is signed
 * after the charge. The caller has already checked who may sell what at
 * which price.
 */
export async function openPaymentLink(
  db: SupabaseClient,
  input: OpenPaymentLinkInput,
): Promise<PaymentLinkResult | { error: string }> {
  const { product, profileId, loginPhone, child, parent, health, actor } = input;
  const priced = staffOrderColumns(
    product,
    { discount: input.discount, manualCard: input.manualCard, freeReason: null },
    actor.id,
    { profileId, loginPhone, child, parent },
  );
  if (!priced.ok) return { error: priced.problem };
  const amount = priced.paid;
  const planName = orderPlanName(product.name_he, priced.columns);

  const { data: order, error: orderError } = (await typedFrom(db, "orders")
    .insert({
      ...priced.columns,
      status: "pending",
      payment_provider: "isracard",
      // Marks the order as a Payment link and names its seller once paid.
      payment_link_by: actor.id,
      // A card the Admin types now, with the parent's spoken agreement.
      ...(input.cardEntry ? { card_entered_by: actor.id, card_entry_consent_at: new Date().toISOString() } : {}),
    })
    .select("id")
    .single()) as { data: { id: string } | null; error: { message: string } | null };
  if (orderError || !order) {
    console.error("[payment-link] order insert failed:", orderError?.message);
    return { error: "שגיאה ביצירת ההזמנה" };
  }

  const agreement = await insertUnsignedAgreement(db, {
    orderId: order.id,
    branchId: product.branch_id,
    profileId,
    parent,
    child,
    health,
    planName,
    priceIls: amount,
    startsOn: israelToday(),
    paymentLabel: PAYMENT_METHOD_LABELS_HE.card,
  });
  if (!agreement) {
    await typedFrom(db, "orders").update({ status: "failed" }).eq("id", order.id);
    return { error: "שגיאה בשמירת ההסכם" };
  }
  const url = agreementLink(agreement.id);
  const sendsLink = input.sendWhatsApp && !input.cardEntry;

  // The newest link is the only one the parent can pay: older unpaid links
  // for this child close before this one is sent, so two messages can never
  // mean two charges. One being charged right now (charging) is left to
  // finish. If they cannot be closed, this link is not sent at all.
  const { error: supersedeError } = await typedFrom(db, "orders")
    .update({ status: "failed", fulfillment_error: SUPERSEDED_NOTE })
    .eq("profile_id", profileId)
    .not("payment_link_by", "is", null)
    .in("status", ["pending", "expired"])
    .neq("id", order.id);
  if (supersedeError) {
    console.error("[payment-link] closing older links failed:", supersedeError.message);
    await typedFrom(db, "orders").update({ status: "failed" }).eq("id", order.id);
    return { error: "שגיאה ביצירת הקישור. נסו שוב." };
  }

  // The log and the message do not wait on each other.
  const [, sent] = await Promise.all([
    db.from("activity_logs").insert({
      user_id: profileId,
      action: input.cardEntry ? "card_entry_started" : "payment_link_created",
      actor_id: actor.id,
      actor_name: actor.name ?? "צוות",
      metadata: {
        orderId: order.id,
        productId: product.id,
        amountIls: amount,
        ...(input.discount ? { listPriceIls: priced.listPrice } : {}),
        ...(input.manualCard ? { manualCard: input.manualCard } : {}),
      },
    }),
    sendsLink
      ? sendPaymentLink(parent.phone, {
          parentName: parent.name,
          childName: child.name,
          planName,
          amount: `₪${amount.toLocaleString("he-IL")}`,
          url,
        })
      : null,
  ]);
  const whatsapp: PaymentLinkResult["whatsapp"] = !sent
    ? { sentTo: null, error: null, skipped: true }
    : sent.success
      ? { sentTo: parent.phone, error: null, skipped: false }
      : {
          sentTo: null,
          // An unset template means Meta has not approved it yet: say so in Hebrew.
          error: sent.error?.includes("not configured") ? "תבנית הוואטסאפ לקישור עוד לא אושרה" : "השליחה נכשלה",
          skipped: false,
        };

  revalidateStaffSurfaces(profileId);
  return { ok: true, orderId: order.id, url, whatsapp, payUrl: input.cardEntry ? staffPayPath(order.id) : null };
}
