/**
 * The check every bot answer passes before it goes out. Pure.
 *
 * Every amount in shekels must be a price in the catalog, no answer may name
 * a price per session (the academy shows none, owner 2026-12-09), and an
 * answer stays short enough to read on a phone. Links do not count as words.
 */
import { hasSessionPrice, shekelAmounts } from "@/lib/plans/blurb";

export const MAX_ANSWER_WORDS = 120;

const URL_PATTERN = /https?:\/\/\S+/g;

export function answerWords(text: string): number {
  return text.replace(URL_PATTERN, " ").split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
}

/** What is wrong with an answer, in words the model reads; empty when it may go out. */
export function answerProblems(text: string, catalogPrices: readonly number[]): string[] {
  const problems: string[] = [];
  if (text.trim() === "") problems.push("התשובה ריקה");
  const unknown = shekelAmounts(text).filter((amount) => !catalogPrices.includes(amount));
  if (unknown.length > 0) problems.push(`סכום שאינו מחיר בקטלוג: ${unknown.join(", ")}`);
  if (hasSessionPrice(text)) problems.push("מחיר לאימון בודד, שהאקדמיה לא מציגה");
  const words = answerWords(text);
  if (words > MAX_ANSWER_WORDS) problems.push(`${words} מילים, יותר מ-${MAX_ANSWER_WORDS}`);
  return problems;
}

/** The answer with each join link the bot was given that it did not already write, one per line. */
export function withLinks(text: string, links: readonly string[]): string {
  const missing = [...new Set(links)].filter((link) => !text.includes(link));
  return [text.trim(), ...missing].filter((part) => part !== "").join("\n");
}
