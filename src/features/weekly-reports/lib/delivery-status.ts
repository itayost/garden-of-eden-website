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
import { playerSkipLabel, skipLabel } from "./delivery";

export type MessageState = "sent" | "not_needed" | "failed" | "unknown";

export interface MessageOutcome {
  who: "parent" | "player";
  state: MessageState;
  /** "להורה: נשלח בוואטסאפ", "לשחקן: לא נשלח, אין טלפון לשחקן". */
  text: string;
  /** The reader opened the report's link (the player's stamp is shared with the dashboard card). */
  opened: boolean;
  /**
   * "ההורה פתח את הדוח" / "ההורה עוד לא פתח": said for a message that carried
   * the link, and for a player who read it on the dashboard; null otherwise.
   */
  openedText: string | null;
  /** The list's short form of openedText: "פתח", "לא פתח", "קרא", "לא קרא". */
  openedShort: string | null;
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

const UNKNOWN_REASON = "סיבה לא ידועה";

/** The code before the colon: a failed send is stored as `whatsapp_failed: <error>`. */
function codeOf(stored: string): string {
  return stored.split(":")[0].trim();
}

const OPEN_WORDS = {
  parent: { yes: ["ההורה פתח את הדוח", "פתח"], no: ["ההורה עוד לא פתח", "לא פתח"] },
  player: { yes: ["השחקן קרא את הדוח", "קרא"], no: ["השחקן עוד לא קרא", "לא קרא"] },
} as const;

/**
 * Whether the reader opened it. Only a message with the report's link can be
 * opened: "התגעגענו" carries none. A player whose WhatsApp did not go may
 * still have read it on the dashboard, so "read" is said then too.
 */
function openedWords(
  who: "parent" | "player",
  opened: boolean,
  carriesLink: boolean,
  state: MessageState,
): Pick<MessageOutcome, "openedText" | "openedShort"> {
  const words = OPEN_WORDS[who];
  if (opened) return { openedText: words.yes[0], openedShort: words.yes[1] };
  if (carriesLink && state === "sent") return { openedText: words.no[0], openedShort: words.no[1] };
  return { openedText: null, openedShort: null };
}

function withOpened(outcome: Omit<MessageOutcome, "openedText" | "openedShort">, carriesLink: boolean): MessageOutcome {
  return { ...outcome, ...openedWords(outcome.who, outcome.opened, carriesLink, outcome.state) };
}

function parentOutcomeOf(row: DeliveryRow): Omit<MessageOutcome, "openedText" | "openedShort"> {
  const base = { who: "parent" as const, opened: row.parentOpened };
  if (row.parentMessageId) return { ...base, state: "sent", text: "להורה: נשלח בוואטסאפ" };
  if (!row.parentSkipReason) return { ...base, state: "unknown", text: "להורה: לא נרשם אם נשלח" };
  // "adult" also covers a minor whose family said no parent is needed, so the line names no age.
  if (codeOf(row.parentSkipReason) === "adult") return { ...base, state: "not_needed", text: "להורה: לא נדרש" };
  return { ...base, state: "failed", text: `להורה: לא נשלח, ${skipLabel(row.parentSkipReason) ?? UNKNOWN_REASON}` };
}

/**
 * The player's message. A report sent before players got their own message
 * (2026-12-01) has no player stamp: no line, unless the player read it on
 * the dashboard, which is still worth saying.
 */
function playerOutcomeOf(row: DeliveryRow): Omit<MessageOutcome, "openedText" | "openedShort"> | null {
  const base = { who: "player" as const, opened: row.playerOpened };
  if (row.playerMessageId) return { ...base, state: "sent", text: "לשחקן: נשלח בוואטסאפ" };
  if (!row.playerSkipReason) {
    return row.playerOpened ? { ...base, state: "not_needed", text: "לשחקן: לא נשלחה הודעה נפרדת" } : null;
  }
  if (codeOf(row.playerSkipReason) === "same_phone") {
    return { ...base, state: "not_needed", text: "לשחקן: לא נדרש, ההודעה להורה הגיעה לאותו מספר" };
  }
  return {
    ...base,
    state: "failed",
    text: `לשחקן: לא נשלח, ${playerSkipLabel(row.playerSkipReason) ?? UNKNOWN_REASON}`,
  };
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
      // The close also takes approved rows that missed every send window.
      detail: "השבוע נסגר לפני שהדוח נשלח",
      failed: true,
      messages: [],
    };
  }
  if (row.status !== "sent") return null;

  const report = row.kind === "report";
  const parent = withOpened(parentOutcomeOf(row), report);
  const player = report ? playerOutcomeOf(row) : null;
  const messages = player ? [parent, withOpened(player, true)] : [parent];
  const has = (state: MessageState) => messages.some((m) => m.state === state);
  if (has("sent") && !has("failed")) return { overall: "sent", headline: "נשלח", detail: null, failed: false, messages };
  if (has("sent")) return { overall: "partly", headline: "נשלח חלקית", detail: null, failed: true, messages };
  if (!has("failed") && has("unknown")) {
    return { overall: "unknown", headline: "לא נרשם אם נשלח", detail: appLine(row.kind), failed: false, messages };
  }
  return { overall: "not_sent", headline: "לא נשלח בוואטסאפ", detail: appLine(row.kind), failed: has("failed"), messages };
}

/** The report left the queue (sent, or its week closed): the list and the reader show its delivery, not its status. */
export function hasLeftQueue(delivery: DeliveryStatus | null): delivery is DeliveryStatus {
  return delivery !== null && delivery.overall !== "waiting";
}
