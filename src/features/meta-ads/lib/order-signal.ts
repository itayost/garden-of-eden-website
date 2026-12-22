import "server-only";

import { isIP } from "net";
import { cookies, headers } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";
import { typedFrom } from "@/lib/supabase/helpers";
import { metaCookie, purchaseEvent, type AdSignal, type PurchasedOrder } from "./purchase-event";
import { pixelIdFrom } from "./pixel-rules";

const GRAPH_URL = "https://graph.facebook.com/v27.0";
const SOURCE_URL = "https://www.edengarden.co.il/join";
const SEND_TIMEOUT_MS = 8_000;
const KEEP_UNPAID_DAYS = 30;

/** The dataset and its token, or null while purchases are not reported. */
function metaTarget(): { pixelId: string; token: string } | null {
  const pixelId = pixelIdFrom(process.env.NEXT_PUBLIC_META_PIXEL_ID);
  const token = process.env.META_CAPI_ACCESS_TOKEN?.trim();
  return pixelId && token ? { pixelId, token } : null;
}

/**
 * Keeps what ties a new order to the ad that brought the parent, until the
 * order is paid. Only for a visitor the pixel already saw (it set a cookie).
 * Never throws: a checkout does not fail over an ad report.
 */
export async function recordOrderSignal(db: SupabaseClient, orderId: string, ip: string): Promise<void> {
  try {
    if (!metaTarget()) return;
    const [jar, h] = await Promise.all([cookies(), headers()]);
    const fbp = metaCookie(jar.get("_fbp")?.value);
    const fbc = metaCookie(jar.get("_fbc")?.value);
    const userAgent = h.get("user-agent")?.slice(0, 500);
    if ((!fbp && !fbc) || !userAgent) return;

    const { error } = await typedFrom(db, "order_ad_signals").insert({
      order_id: orderId,
      fbp,
      fbc,
      client_ip: isIP(ip) ? ip : null,
      user_agent: userAgent,
    });
    if (error) console.error(`[meta-ads] signal of order ${orderId} not kept:`, error.message);

    const cutoff = new Date(Date.now() - KEEP_UNPAID_DAYS * 86_400_000).toISOString();
    const { error: cleanupError } = await typedFrom(db, "order_ad_signals").delete().lt("created_at", cutoff);
    if (cleanupError) console.error("[meta-ads] old signals not cleared:", cleanupError.message);
  } catch (error) {
    console.error(`[meta-ads] signal of order ${orderId} failed:`, error);
  }
}

/**
 * Reports a paid order to Meta when its checkout left a signal, then drops
 * the signal. An order staff opened (a Payment link, cash) has none, so it
 * is never reported. Never throws.
 */
export async function reportPurchase(db: SupabaseClient, orderId: string): Promise<void> {
  const target = metaTarget();
  if (!target) return;
  try {
    const { data: signal, error: signalError } = (await typedFrom(db, "order_ad_signals")
      .select("fbp, fbc, client_ip, user_agent")
      .eq("order_id", orderId)
      .maybeSingle()) as { data: AdSignal | null; error: { message: string } | null };
    if (signalError) throw new Error(signalError.message);
    if (!signal) return;

    const { data: order, error: orderError } = (await typedFrom(db, "orders")
      .select("id, product_id, amount_ils, payer_phone, email, paid_at")
      .eq("id", orderId)
      .single()) as { data: PurchasedOrder | null; error: { message: string } | null };
    if (orderError || !order) throw new Error(orderError?.message ?? "order not found");

    const response = await fetch(`${GRAPH_URL}/${target.pixelId}/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${target.token}` },
      body: JSON.stringify({ data: [purchaseEvent(order, signal, SOURCE_URL)] }),
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`Meta answered ${response.status}: ${(await response.text()).slice(0, 500)}`);

    const { error: dropError } = await typedFrom(db, "order_ad_signals").delete().eq("order_id", orderId);
    if (dropError) console.error(`[meta-ads] signal of order ${orderId} not cleared:`, dropError.message);
  } catch (error) {
    console.error(`[meta-ads] purchase of order ${orderId} not reported:`, error);
  }
}
