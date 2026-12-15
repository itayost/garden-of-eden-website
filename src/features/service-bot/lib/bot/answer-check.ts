/**
 * The check every bot answer passes before it goes out. Pure.
 *
 * Every amount in shekels must be one the bot was given (a catalog price or
 * an amount in a plan's own words, the terms or the cancellation policy), no
 * answer may name a price per session (the academy shows none, owner
 * 2026-12-09), and an answer stays short enough to read on a phone. Links do
 * not count as words.
 */
import { hasSessionPrice, shekelAmounts } from "@/lib/plans/blurb";

export const MAX_ANSWER_WORDS = 120;

const URL_PATTERN = /https?:\/\/\S+/g;

export function answerWords(text: string): number {
  return text.replace(URL_PATTERN, " ").split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
}

/** What is wrong with an answer, in words the model reads; empty when it may go out. */
export function answerProblems(text: string, knownAmounts: readonly number[]): string[] {
  const unknown = shekelAmounts(text).filter((amount) => !knownAmounts.includes(amount));
  const words = answerWords(text);
  return [
    text.trim() === "" ? "התשובה ריקה" : null,
    unknown.length > 0 ? `סכום שלא מופיע בקטלוג או בידע שקיבלת: ${unknown.join(", ")}` : null,
    hasSessionPrice(text) ? "מחיר לאימון בודד, שהאקדמיה לא מציגה" : null,
    words > MAX_ANSWER_WORDS ? `${words} מילים, יותר מ-${MAX_ANSWER_WORDS}` : null,
  ].filter((problem): problem is string => problem !== null);
}

/** The answer with each join link the bot was given that it did not already write, one per line. */
export function withLinks(text: string, links: readonly string[]): string {
  const missing = [...new Set(links)].filter((link) => !text.includes(link));
  return [text.trim(), ...missing].filter((part) => part !== "").join("\n");
}
