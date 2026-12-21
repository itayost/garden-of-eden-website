/**
 * Incoming WhatsApp webhooks from Meta: the signature check and the reading
 * of customer messages out of the payload. Pure.
 *
 * Meta signs the raw body with the app secret (X-Hub-Signature-256,
 * "sha256=<hex>"). The payload groups changes by WhatsApp account; only
 * `messages` changes for our number carry customer messages, beside status
 * updates of what we sent, which are left out here.
 */
import { verifyWebhookSignature } from "@/lib/webhook-security";

/** The longest body and contact name the inbox tables keep (their CHECKs). */
const MAX_BODY_LENGTH = 4096;
const MAX_NAME_LENGTH = 200;

export interface InboundMessage {
  /** Meta's message id (wamid). */
  readonly waMessageId: string;
  /** The sender's WhatsApp id: digits, 972XXXXXXXXX for Israel. */
  readonly phone: string;
  /** The name on the sender's WhatsApp profile. */
  readonly contactName: string | null;
  readonly kind: string;
  /** The words of the message: text, button or list choice, or a media caption. */
  readonly body: string | null;
  /** ISO time Meta says the message was sent. */
  readonly sentAt: string;
}

export function verifyMetaSignature(rawBody: string, header: string | null, appSecret: string): boolean {
  if (!appSecret || !header?.startsWith("sha256=")) return false;
  const given = header.slice("sha256=".length);
  // Checked here because the shared check's hex decoding would quietly drop bad digits.
  if (!/^[0-9a-f]{64}$/i.test(given)) return false;
  return verifyWebhookSignature(rawBody, given, appSecret).valid;
}

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json => typeof value === "object" && value !== null && !Array.isArray(value);
const asArray = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const asString = (value: unknown): string | null => (typeof value === "string" ? value : null);

/** Message types that are not something a person wrote to us. */
const IGNORED_TYPES = new Set(["reaction", "system", "ephemeral"]);
const MEDIA_TYPES = new Set(["image", "video", "document", "audio", "sticker"]);

/**
 * Trimmed text cut to `max` characters, or null when nothing is left. Cuts by
 * code point, as Postgres counts, so an emoji is never split in half, and
 * drops NUL, which Postgres text refuses.
 */
function cleanText(value: string | null, max: number): string | null {
  const trimmed = value?.replace(/\u0000/g, "").trim() ?? "";
  return trimmed === "" ? null : Array.from(trimmed).slice(0, max).join("");
}

function interactiveParts(interactive: unknown): { kind: string; body: string | null } {
  if (!isObject(interactive)) return { kind: "interactive", body: null };
  if (interactive.type === "nfm_reply") return { kind: "flow_reply", body: null };
  const reply = interactive.button_reply ?? interactive.list_reply;
  return { kind: "interactive", body: isObject(reply) ? asString(reply.title) : null };
}

function kindAndBody(message: Json, type: string): { kind: string; body: string | null } {
  if (type === "text") return { kind: "text", body: isObject(message.text) ? asString(message.text.body) : null };
  if (type === "button") return { kind: "button", body: isObject(message.button) ? asString(message.button.text) : null };
  if (type === "interactive") return interactiveParts(message.interactive);
  if (MEDIA_TYPES.has(type)) {
    const media = message[type];
    return { kind: type, body: isObject(media) ? asString(media.caption) : null };
  }
  if (type === "location") {
    const place = isObject(message.location) ? message.location : {};
    const words = [asString(place.name), asString(place.address)].filter(Boolean).join(", ");
    return { kind: "location", body: words || null };
  }
  if (type === "contacts") return { kind: "contacts", body: null };
  return { kind: "other", body: null };
}

function readMessage(message: unknown, names: ReadonlyMap<string, string>): InboundMessage | null {
  if (!isObject(message)) return null;
  const id = asString(message.id);
  const from = asString(message.from);
  const type = asString(message.type);
  const seconds = Number(asString(message.timestamp));
  if (!id || !from || !/^[0-9]{8,15}$/.test(from) || !type || !(seconds > 0)) return null;
  const sentAt = new Date(seconds * 1000);
  if (Number.isNaN(sentAt.getTime())) return null;
  if (IGNORED_TYPES.has(type)) return null;
  const { kind, body } = kindAndBody(message, type);
  return {
    waMessageId: id,
    phone: from,
    contactName: names.get(from) ?? null,
    kind,
    body: cleanText(body, MAX_BODY_LENGTH),
    sentAt: sentAt.toISOString(),
  };
}

function contactNames(contacts: unknown): Map<string, string> {
  const pairs = asArray(contacts).flatMap((contact) => {
    if (!isObject(contact)) return [];
    const waId = asString(contact.wa_id);
    const name = isObject(contact.profile) ? cleanText(asString(contact.profile.name), MAX_NAME_LENGTH) : null;
    return waId && name ? [[waId, name] as const] : [];
  });
  return new Map(pairs);
}

/** The customer messages to `phoneNumberId` in one webhook payload, in the order Meta sent them. */
export function parseInboundMessages(payload: unknown, phoneNumberId: string): InboundMessage[] {
  if (!phoneNumberId || !isObject(payload)) return [];
  return asArray(payload.entry).flatMap((entry) =>
    asArray(isObject(entry) ? entry.changes : null).flatMap((change) => {
      if (!isObject(change) || change.field !== "messages" || !isObject(change.value)) return [];
      const value = change.value;
      if (!isObject(value.metadata) || value.metadata.phone_number_id !== phoneNumberId) return [];
      const names = contactNames(value.contacts);
      return asArray(value.messages).flatMap((message) => {
        const read = readMessage(message, names);
        return read ? [read] : [];
      });
    }),
  );
}
