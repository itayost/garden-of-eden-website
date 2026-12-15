/**
 * The Anthropic client of the weekly report writer. No ANTHROPIC_API_KEY, no
 * client, and no reports: the write job logs and stops.
 */
import "server-only";

import Anthropic from "@anthropic-ai/sdk";

export interface ClientLimits {
  timeoutMs: number;
  maxRetries: number;
}

/**
 * A direct request must not hold the write route past its 300 seconds: two
 * minutes a try and one retry, while the job starts no new request after its
 * deadline.
 */
export const JOB_LIMITS: ClientLimits = { timeoutMs: 120_000, maxRetries: 1 };

/**
 * כתוב מחדש and בן / בת run inside the queue page's 120 seconds, after a few
 * reads: one try that gives up in time for the action to answer.
 */
export const QUEUE_LIMITS: ClientLimits = { timeoutMs: 90_000, maxRetries: 0 };

const apiKey = () => (process.env.ANTHROPIC_API_KEY ?? "").trim();

/** Whether the key is set; the WhatsApp screen says so when it is not. */
export function anthropicConfigured(): boolean {
  return apiKey() !== "";
}

export function anthropicClient(limits: ClientLimits = JOB_LIMITS): Anthropic | null {
  if (!anthropicConfigured()) return null;
  return new Anthropic({ apiKey: apiKey(), timeout: limits.timeoutMs, maxRetries: limits.maxRetries });
}

/** A failed API call named by its HTTP status and error type only: never the request, which holds private data. */
export function apiErrorLabel(error: unknown): string {
  if (error instanceof Anthropic.APIError) return `${error.status ?? "no status"} ${error.type ?? "no type"}`;
  return error instanceof Error ? error.name : typeof error;
}

/** A failed API call as a log line and an Error, named by apiErrorLabel(). */
export function apiFailure(what: string, error: unknown): Error {
  const label = apiErrorLabel(error);
  console.error(`[weekly-reports] ${what} failed:`, label);
  return new Error(`Weekly reports: ${what} failed (${label})`);
}
