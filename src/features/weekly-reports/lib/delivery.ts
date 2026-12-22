/**
 * Whether a sent Weekly report or "התגעגענו" also goes to the parent on
 * WhatsApp, and whether a Weekly report goes to the player, and why not when
 * it does not. Pure: the dates are Israel calendar days, the caller passes
 * them. The player sees the report on the dashboard either way.
 */
import { ADULT_AGE, ageOn } from "@/features/parent-phone/lib/prompt";
import { normalizePhoneIL } from "@/lib/validations/common";

export type SkipReason = "no_template" | "no_phone" | "adult" | "whatsapp_failed";

/** What the queue shows for a parent message that did not go out. */
export const SKIP_REASON_LABELS: Record<SkipReason, string> = {
  no_template: "אין תבנית וואטסאפ מאושרת",
  no_phone: "אין טלפון של הורה",
  adult: "מעל גיל 18",
  whatsapp_failed: "השליחה בוואטסאפ נכשלה",
};

export interface ParentDeliveryInput {
  guardianPhone: string | null;
  guardianNotNeeded: boolean;
  birthdate: string | null;
  today: string;
  /** The WhatsApp template name for this kind is set. */
  templateConfigured: boolean;
}

export type ParentDelivery = { send: true; phone: string } | { send: false; reason: SkipReason };

/**
 * A Trainee of 18 or more, or one who said no parent is needed, gets no
 * parent message. An unknown birthdate is not a reason to skip.
 */
export function parentDelivery(input: ParentDeliveryInput): ParentDelivery {
  const adult = input.birthdate !== null && ageOn(input.birthdate, input.today) >= ADULT_AGE;
  if (adult || input.guardianNotNeeded) return { send: false, reason: "adult" };

  const phone = normalizePhoneIL(input.guardianPhone);
  if (phone === null) return { send: false, reason: "no_phone" };

  if (!input.templateConfigured) return { send: false, reason: "no_template" };
  return { send: true, phone };
}

/**
 * Stored as `parent_skip_reason` on a report the family's stop closed before it
 * went out (`stopReports()`), so the queue can say why it was not sent.
 */
export const STOPPED_SKIP = "stopped";

/** The code of a stored skip reason: a failed send is stored as `whatsapp_failed: <error>`. */
export function skipCode(stored: string): string {
  return stored.split(":")[0].trim();
}

/**
 * Skips that are not a failure: a parent message is not needed for a player
 * of 18 or over (or one whose family said so), nor a player message when the
 * parent's went to the player's own number.
 */
export const PARENT_SKIP_NOT_NEEDED: readonly SkipReason[] = ["adult"];
export const PLAYER_SKIP_NOT_NEEDED: readonly PlayerSkipReason[] = ["same_phone"];

/** The label of a stored `parent_skip_reason`, by the code before the colon. */
export function skipLabel(stored: string | null): string | null {
  if (!stored) return null;
  const code = skipCode(stored);
  return Object.hasOwn(SKIP_REASON_LABELS, code) ? SKIP_REASON_LABELS[code as SkipReason] : null;
}

export type PlayerSkipReason = "no_phone" | "same_phone" | "no_template" | "whatsapp_failed";

/** What the queue shows for a player message that did not go out. */
export const PLAYER_SKIP_LABELS: Record<PlayerSkipReason, string> = {
  no_phone: "אין טלפון לשחקן",
  same_phone: "לשחקן אותו מספר כמו להורה",
  no_template: "אין תבנית וואטסאפ לשחקן",
  whatsapp_failed: "השליחה לשחקן נכשלה",
};

export interface PlayerDeliveryInput {
  /** The player's own number, `profiles.phone`. */
  playerPhone: string | null;
  /** The number the parent's message goes to, or null when none goes. */
  parentPhone: string | null;
  /** The player template name is set. */
  templateConfigured: boolean;
}

export type PlayerDelivery = { send: true; phone: string } | { send: false; reason: PlayerSkipReason };

/**
 * The player gets the Weekly report on WhatsApp at their own number, except
 * when the parent's message goes to that same number (owner, 2026-12-01): one
 * message per phone, the parent's. Only for a Weekly report; "התגעגענו" stays
 * the parent's.
 */
export function playerDelivery(input: PlayerDeliveryInput): PlayerDelivery {
  const phone = normalizePhoneIL(input.playerPhone);
  if (phone === null) return { send: false, reason: "no_phone" };
  if (input.parentPhone !== null && normalizePhoneIL(input.parentPhone) === phone) {
    return { send: false, reason: "same_phone" };
  }
  if (!input.templateConfigured) return { send: false, reason: "no_template" };
  return { send: true, phone };
}

/** The label of a stored `player_skip_reason`, read like skipLabel(). */
export function playerSkipLabel(stored: string | null): string | null {
  if (!stored) return null;
  const code = skipCode(stored);
  return Object.hasOwn(PLAYER_SKIP_LABELS, code) ? PLAYER_SKIP_LABELS[code as PlayerSkipReason] : null;
}
