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
import {
  PARENT_SKIP_NOT_NEEDED,
  PLAYER_SKIP_NOT_NEEDED,
  playerSkipLabel,
  skipCode,
  skipLabel,
  STOPPED_SKIP,
} from "./delivery";

export type MessageState = "sent" | "not_needed" | "failed" | "unknown";

export interface MessageOutcome {
  who: "parent" | "player";
  state: MessageState;
  /** "להורה: נשלח בוואטסאפ", "לשחקן: לא נשלח, אין טלפון לשחקן". */
  text: string;
  /**
   * Whether the reader opened the report: true or false for a message that
   * carried the link, true for a player who read it on the dashboard (the
   * player's stamp is shared with the dashboard card), null where there is
   * nothing to say ("התגעגענו" carries no link; a message that did not go).
   */
  seen: boolean | null;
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

function seenOf(opened: boolean, carriesLink: boolean, state: MessageState): boolean | null {
  if (opened) return true;
  return carriesLink && state === "sent" ? false : null;
}

function parentOutcomeOf(row: DeliveryRow, carriesLink: boolean): MessageOutcome {
  const line = (state: MessageState, text: string): MessageOutcome => ({
    who: "parent",
    state,
    text,
    seen: seenOf(row.parentOpened, carriesLink, state),
  });
  if (row.parentMessageId) return line("sent", "להורה: נשלח בוואטסאפ");
  if (!row.parentSkipReason) return line("unknown", "להורה: לא נרשם אם נשלח");
  // "adult" also covers a minor whose family said no parent is needed, so the line names no age.
  const code = skipCode(row.parentSkipReason);
  if (PARENT_SKIP_NOT_NEEDED.some((reason) => reason === code)) {
    return line("not_needed", "להורה: לא נדרש");
  }
  return line("failed", `להורה: לא נשלח, ${skipLabel(row.parentSkipReason) ?? UNKNOWN_REASON}`);
}

/**
 * The player's message. A report sent before players got their own message
 * (2026-12-01) has no player stamp: no line, unless the player read it on
 * the dashboard, which is still worth saying.
 */
function playerOutcomeOf(row: DeliveryRow): MessageOutcome | null {
  const line = (state: MessageState, text: string): MessageOutcome => ({
    who: "player",
    state,
    text,
    seen: seenOf(row.playerOpened, true, state),
  });
  if (row.playerMessageId) return line("sent", "לשחקן: נשלח בוואטסאפ");
  if (!row.playerSkipReason) return row.playerOpened ? line("not_needed", "לשחקן: לא נשלחה הודעה נפרדת") : null;
  const code = skipCode(row.playerSkipReason);
  if (PLAYER_SKIP_NOT_NEEDED.some((reason) => reason === code)) {
    return line("not_needed", "לשחקן: לא נדרש, ההודעה להורה הגיעה לאותו מספר");
  }
  return line("failed", `לשחקן: לא נשלח, ${playerSkipLabel(row.playerSkipReason) ?? UNKNOWN_REASON}`);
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
  if (row.status === "not_sent" && row.parentSkipReason === STOPPED_SKIP) {
    return {
      overall: "not_sent",
      headline: "לא נשלח",
      detail: "הדוחות לשחקן הופסקו לבקשת המשפחה",
      failed: false,
      messages: [],
    };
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

  // Only a Weekly report carries a link, and only it has a player message.
  const report = row.kind === "report";
  const parent = parentOutcomeOf(row, report);
  const player = report ? playerOutcomeOf(row) : null;
  const messages = player ? [parent, player] : [parent];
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
