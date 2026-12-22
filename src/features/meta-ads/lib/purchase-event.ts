import { createHash } from "crypto";
import { formatPhoneToInternational } from "@/lib/validations/common";

/** What the parent's browser carried when they started the checkout. */
export interface AdSignal {
  /** Meta's browser id and click id cookies (_fbp, _fbc). */
  fbp: string | null;
  fbc: string | null;
  client_ip: string | null;
  user_agent: string;
}

export interface PurchasedOrder {
  id: string;
  product_id: string;
  amount_ils: number;
  payer_phone: string;
  email: string | null;
  paid_at: string;
}

const COOKIE = /^fb\.\d\.\d{10,16}\.[\w.-]{1,500}$/;

/** A Meta cookie as Meta writes it, or null: anyone can send any cookie. */
export function metaCookie(value: string | undefined): string | null {
  return value && COOKIE.test(value) ? value : null;
}

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

/**
 * The Purchase event Meta gets for one paid order. The parent who paid is
 * matched by hashed phone and email; nothing about the child is ever sent.
 * The event id is the order's, so a repeated send counts once.
 */
export function purchaseEvent(order: PurchasedOrder, signal: AdSignal, sourceUrl: string) {
  const phone = formatPhoneToInternational(order.payer_phone).replace(/\D/g, "");
  const email = order.email?.trim().toLowerCase();
  return {
    event_name: "Purchase",
    event_time: Math.floor(new Date(order.paid_at).getTime() / 1000),
    event_id: `purchase-${order.id}`,
    event_source_url: sourceUrl,
    action_source: "website",
    user_data: {
      ...(phone ? { ph: [sha256(phone)] } : {}),
      ...(email ? { em: [sha256(email)] } : {}),
      country: [sha256("il")],
      ...(signal.fbp ? { fbp: signal.fbp } : {}),
      ...(signal.fbc ? { fbc: signal.fbc } : {}),
      ...(signal.client_ip ? { client_ip_address: signal.client_ip } : {}),
      client_user_agent: signal.user_agent,
    },
    custom_data: {
      currency: "ILS",
      value: Number(order.amount_ils),
      content_type: "product",
      content_ids: [order.product_id],
    },
  };
}
