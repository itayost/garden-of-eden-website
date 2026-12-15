/**
 * The academy's numbers as the site links them. WhatsApp links go to the
 * system's number (054-932-1945), where the service bot and the staff inbox
 * answer; calls and the business details stay on the staff phone
 * (052-577-9446), a separate WhatsApp Business app number.
 */

/** wa.me digits of the system's WhatsApp number. */
const SITE_WHATSAPP = "972549321945";

/** tel: digits of the staff phone. */
export const STAFF_PHONE = "972525779446";

/** A wa.me link to the system's number, with a first message when given. */
export function siteWhatsAppUrl(text?: string): string {
  const base = `https://wa.me/${SITE_WHATSAPP}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}
