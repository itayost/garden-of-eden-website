/**
 * Whether a Weekly report or "התגעגענו" reached the family, as the queue and
 * the reader show it: one overall state and a line for each WhatsApp message
 * (the parent's, and the player's for a Weekly report). Pure: it reads the
 * row's status and the stamps the send job left (`*_message_id`, or
 * `*_skip_reason` when nothing went).
 *
 * A skip that is not a failure (the player is 18 or over, or the parent's
 * message went to the player's own number) is "not needed", never "not sent".
 */
import { PLAYER_SKIP_LABELS, SKIP_REASON_LABELS, type PlayerSkipReason, type SkipReason } from "./delivery";

export type MessageState = "sent" | "not_needed" | "failed" | "unknown";

export interface MessageOutcome {
  who: "parent" | "player";
  state: MessageState;
  /** "להורה: נשלח בוואטסאפ", "לשחקן: לא נשלח, אין טלפון לשחקן". */
  text: string;
  /** The reader opened the report's link (the player's stamp is shared with the dashboard card). */
  opened: boolean;
}

/**
 * waiting: not sent yet (pending, held or approved); sent: every message that
 * should go went; partly: one went and another did not; not_sent: no message
 * went, or the week closed before the report was approved; unknown: sent, but
 * the job recorded nothing about the parent's message.
 */
export type DeliveryOverall = "waiting" | "sent" | "partly" | "not_sent" | "unknown";

export interface DeliveryStatus {
  overall: DeliveryOverall;
  /** "נשלח", "נשלח חלקית", "לא נשלח", "עוד לא נשלח". */
  headline: string;
  /** Why, or what happens next; null when the headline says it all. */
  detail: string | null;
  /** A message should have gone and did not: the queue shows it in red. */
  failed: boolean;
  /** Empty before the row was sent. */
  messages: MessageOutcome[];
}

export interface DeliveryRow {
  kind: string;
  status: string;
  parentMessageId: string | null;
  parentSkipReason: string | null;
  playerMessageId: string | null;
  playerSkipReason: string | null;
  parentOpened: boolean;
  playerOpened: boolean;
}

const WAITING_DETAIL: Readonly<Record<string, string>> = {
  pending: "ממתין לאישור",
  held: "מעוכב, ממתין לאישור",
  approved: "אושר, יישלח בחלון השליחה הבא",
};

const NOT_NEEDED_PARENT: readonly SkipReason[] = ["adult"];
const NOT_NEEDED_PLAYER: readonly PlayerSkipReason[] = ["same_phone"];

function codeOf(stored: string): string {
  return stored.split(":")[0].trim();
}

function parentOutcomeOf(row: DeliveryRow): MessageOutcome {
  const base = { who: "parent" as const, opened: row.parentOpened };
  if (row.parentMessageId) return { ...base, state: "sent", text: "להורה: נשלח בוואטסאפ" };
  if (!row.parentSkipReason) return { ...base, state: "unknown", text: "להורה: לא נרשם אם נשלח" };
  const code = codeOf(row.parentSkipReason);
  const label = Object.hasOwn(SKIP_REASON_LABELS, code) ? SKIP_REASON_LABELS[code as SkipReason] : "סיבה לא ידועה";
  if (NOT_NEEDED_PARENT.some((reason) => reason === code)) {
    return { ...base, state: "not_needed", text: `להורה: לא נדרש, ${label}` };
  }
  return { ...base, state: "failed", text: `להורה: לא נשלח, ${label}` };
}

/**
 * The player's message, or null when nothing was recorded: a report sent
 * before players got their own message (2026-12-01) has no player stamp.
 */
function playerOutcomeOf(row: DeliveryRow): MessageOutcome | null {
  const base = { who: "player" as const, opened: row.playerOpened };
  if (row.playerMessageId) return { ...base, state: "sent", text: "לשחקן: נשלח בוואטסאפ" };
  if (!row.playerSkipReason) return null;
  const code = codeOf(row.playerSkipReason);
  const label = Object.hasOwn(PLAYER_SKIP_LABELS, code)
    ? PLAYER_SKIP_LABELS[code as PlayerSkipReason]
    : "סיבה לא ידועה";
  if (NOT_NEEDED_PLAYER.some((reason) => reason === code)) {
    return { ...base, state: "not_needed", text: "לשחקן: לא נדרש, ההודעה להורה הגיעה לאותו מספר" };
  }
  return { ...base, state: "failed", text: `לשחקן: לא נשלח, ${label}` };
}

/** Where the player still sees it when no WhatsApp went out. */
function appLine(kind: string): string {
  return kind === "report" ? "השחקן רואה את הדוח באפליקציה" : "השחקן רואה את ההודעה באפליקציה";
}

/** The delivery of one row, or null for a row that is never sent (the absent list). */
export function deliveryStatus(row: DeliveryRow): DeliveryStatus | null {
  if (row.kind === "absent" || row.status === "listed") return null;
  if (Object.hasOwn(WAITING_DETAIL, row.status)) {
    return { overall: "waiting", headline: "עוד לא נשלח", detail: WAITING_DETAIL[row.status], failed: false, messages: [] };
  }
  if (row.status === "not_sent") {
    return {
      overall: "not_sent",
      headline: "לא נשלח",
      detail: "השבוע נסגר לפני שהדוח אושר",
      failed: true,
      messages: [],
    };
  }
  if (row.status !== "sent") return null;

  const player = row.kind === "report" ? playerOutcomeOf(row) : null;
  const messages = player ? [parentOutcomeOf(row), player] : [parentOutcomeOf(row)];
  const has = (state: MessageState) => messages.some((m) => m.state === state);
  if (has("sent") && !has("failed")) return { overall: "sent", headline: "נשלח", detail: null, failed: false, messages };
  if (has("sent")) return { overall: "partly", headline: "נשלח חלקית", detail: null, failed: true, messages };
  if (!has("failed") && has("unknown")) {
    return { overall: "unknown", headline: "לא נרשם אם נשלח", detail: appLine(row.kind), failed: false, messages };
  }
  return { overall: "not_sent", headline: "לא נשלח בוואטסאפ", detail: appLine(row.kind), failed: has("failed"), messages };
}
