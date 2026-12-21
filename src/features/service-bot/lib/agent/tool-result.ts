/**
 * What every service bot tool gets and gives back: the turn's context and a
 * result for the model, JSON or a refusal in words it can pass on, with a
 * link the server adds to the answer.
 */
import type { Db } from "@/lib/supabase/must-read";
import type { LandingBranchKey } from "@/lib/branches/landing-branches";
import type { JoinCatalog } from "@/features/enrollment/lib/catalog";
import type { NewLead } from "../bot/lead-handoff";
import type { PersonBehind } from "../identify";
import type { BotConversationRead } from "../queries";

export interface BotContext {
  readonly db: Db;
  /** The phone is the WhatsApp id, 972XXXXXXXXX, as leads store it. */
  readonly conversation: Pick<BotConversationRead, "id" | "phone" | "storedBranchId">;
  /** The trainees behind the number; the customer tools act on these only. */
  readonly people: readonly PersonBehind[];
  readonly catalog: JoinCatalog;
}

export interface ToolResult {
  readonly content: string;
  readonly isError: boolean;
  /** A link to add to the answer. */
  readonly link: string | null;
  /** A lead create_lead added in this call; the turn then hands off (bot/lead-handoff.ts). */
  readonly lead?: NewLead;
}

export const ok = (value: unknown, link: string | null = null): ToolResult => ({
  content: JSON.stringify(value),
  isError: false,
  link,
});

export const refused = (message: string): ToolResult => ({ content: message, isError: true, link: null });

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://www.edengarden.co.il").replace(/\/+$/, "");
}

/** A landing branch's row id, from the catalog the turn read. */
export function branchIdOf(catalog: JoinCatalog, key: LandingBranchKey | null): string | null {
  return key ? (catalog.branches.find((branch) => branch.key === key)?.id ?? null) : null;
}
