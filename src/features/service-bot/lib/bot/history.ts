/**
 * The conversation as the bot reads it: the messages of the last 24 hours,
 * at most the newest 20, as user and assistant turns. Pure.
 *
 * A customer message is a user turn; a bot or staff message an assistant
 * turn, staff ones marked as the staff's. Turns of one side in a row are
 * joined, and the history starts at a customer message.
 */
import type Anthropic from "@anthropic-ai/sdk";
import type { MessageAuthor } from "../inbox-rules";
import { messageText } from "../message-text";

export const HISTORY_HOURS = 24;
export const HISTORY_LIMIT = 20;

export interface StoredMessage {
  readonly author: MessageAuthor;
  readonly kind: string;
  readonly body: string | null;
  readonly sentAt: string;
}

type Turn = { role: "user" | "assistant"; content: string };

function turnOf(message: StoredMessage): Turn {
  const text = messageText(message.kind, message.body);
  if (message.author === "customer") return { role: "user", content: text };
  return { role: "assistant", content: message.author === "staff" ? `(הצוות כתב) ${text}` : text };
}

export function botHistory(messages: readonly StoredMessage[], now: Date): Anthropic.Beta.Messages.BetaMessageParam[] {
  const since = now.getTime() - HISTORY_HOURS * 60 * 60 * 1000;
  const recent = messages
    .filter((message) => new Date(message.sentAt).getTime() >= since)
    .toSorted((a, b) => (a.sentAt < b.sentAt ? -1 : a.sentAt > b.sentAt ? 1 : 0))
    .slice(-HISTORY_LIMIT);
  const firstCustomer = recent.findIndex((message) => message.author === "customer");
  if (firstCustomer < 0) return [];
  return recent.slice(firstCustomer).map(turnOf).reduce<Turn[]>((turns, turn) => {
    const last = turns.at(-1);
    return last?.role === turn.role
      ? [...turns.slice(0, -1), { role: turn.role, content: `${last.content}\n\n${turn.content}` }]
      : [...turns, turn];
  }, []);
}

/**
 * Whether the customer's messages since the last bot or staff message hold
 * any words: a question followed by a photo is still answered, not met with
 * the fixed "text only" reply. Takes the messages newest first.
 */
export function unansweredHasText(newestFirst: readonly StoredMessage[]): boolean {
  const end = newestFirst.findIndex((message) => message.author !== "customer");
  return newestFirst.slice(0, end < 0 ? undefined : end).some((message) => message.body !== null);
}
