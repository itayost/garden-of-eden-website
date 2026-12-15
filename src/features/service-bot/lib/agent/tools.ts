/**
 * Runs the service bot's tools on the server. Each answer goes back to the
 * model as JSON; a refusal is an error result in words the model can pass
 * on. hand_off is not run here: it ends the turn (agent/run.ts).
 */
import "server-only";

import { revalidatePath } from "next/cache";
import type { Db } from "@/lib/supabase/must-read";
import { typedFrom } from "@/lib/supabase/helpers";
import { joinHref, type LandingBranchKey } from "@/lib/branches/landing-branches";
import { webhookLeadVerdict, type ExistingLead } from "@/lib/leads/webhook-duplicates";
import { tabByName } from "@/lib/leads/webhook-tab";
import { onlinePaymentsOpen } from "@/lib/payments/online-payments";
import { shownBlurb } from "@/lib/plans/blurb";
import { validityLabel } from "@/lib/plans/validity";
import type { JoinCatalog } from "@/features/enrollment/lib/catalog";
import type { BotConversationRead } from "../queries";
import { conversationsTable } from "../tables";
import type { ToolCall } from "./tools-schema";

/** The leads tab the bot's leads go to, made the first time. */
const BOT_LEAD_TAB_NAME = "וואטסאפ";

export interface BotContext {
  readonly db: Db;
  /** The phone is the WhatsApp id, 972XXXXXXXXX, as leads store it. */
  readonly conversation: Pick<BotConversationRead, "id" | "phone" | "storedBranchId"> & { readonly knownCustomer: boolean };
  readonly catalog: JoinCatalog;
}

export interface ToolResult {
  readonly content: string;
  readonly isError: boolean;
  /** A signup link to add to the answer. */
  readonly link: string | null;
}

const ok = (value: unknown, link: string | null = null): ToolResult => ({
  content: JSON.stringify(value),
  isError: false,
  link,
});
const refused = (message: string): ToolResult => ({ content: message, isError: true, link: null });

function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://www.edengarden.co.il").replace(/\/+$/, "");
}

/** A landing branch's row id, from the catalog the turn read. */
export function branchIdOf(catalog: JoinCatalog, key: LandingBranchKey | null): string | null {
  return key ? (catalog.branches.find((branch) => branch.key === key)?.id ?? null) : null;
}

const productsOf = (context: BotContext, key: LandingBranchKey) => {
  const branchId = branchIdOf(context.catalog, key);
  return branchId ? (context.catalog.catalogs.get(branchId) ?? []) : [];
};

function getCatalog(context: BotContext, branch: LandingBranchKey): ToolResult {
  const products = productsOf(context, branch);
  if (products.length === 0) return refused("אין כרגע מסלולים למכירה באתר בסניף הזה. הצוות יכול לפרט.");
  return ok(
    products.map((product) => ({
      product_id: product.id,
      name: product.name_he,
      price_ils: product.price_ils,
      validity: validityLabel(product.duration_days),
      sessions: product.sessions_total,
      description: shownBlurb(product.blurb_he),
      gift: product.gift_he,
    })),
  );
}

function sendJoinLink(context: BotContext, branch: LandingBranchKey, productId: string | null): ToolResult {
  if (!onlinePaymentsOpen()) {
    return refused("ההרשמה באתר עוד לא פתוחה. הצע להשאיר פרטים (create_lead) כדי שהצוות יחזור.");
  }
  const products = productsOf(context, branch);
  if (products.length === 0) return refused("אין כרגע מסלולים למכירה באתר בסניף הזה.");
  if (productId && !products.some((product) => product.id === productId)) {
    return refused("המסלול הזה לא נמכר בסניף הזה. קרא ל-get_catalog.");
  }
  return ok({ added: true }, `${siteUrl()}${joinHref(branch, productId ?? undefined)}`);
}

async function createLead(context: BotContext, call: Extract<ToolCall, { name: "create_lead" }>): Promise<ToolResult> {
  const { db, conversation } = context;
  if (conversation.knownCustomer) return refused("המספר הזה כבר רשום אצלנו כמתאמן או הורה, אין צורך בליד.");

  const tab = await tabByName(db, BOT_LEAD_TAB_NAME);
  if ("error" in tab) throw new Error(`lead tab: ${tab.error}`);
  const { data: existing, error: readError } = await typedFrom(db, "leads")
    .select("id, tab_id")
    .eq("phone", conversation.phone)
    .order("created_at", { ascending: false });
  if (readError) throw new Error(`leads read: ${readError.message}`);
  // Any tab: the bot's tab has no campaign of its own, so a phone staff already hold is not added again.
  const verdict = webhookLeadVerdict({ perTab: false, targetTabId: tab.tabId, existing: (existing ?? []) as ExistingLead[] });
  if (verdict.duplicateOf) return ok({ recorded: false, already_known: true });

  const { error } = await typedFrom(db, "leads").insert({
    phone: conversation.phone,
    name: call.playerName,
    is_from_haifa: call.branch === "haifa",
    note: call.note,
    source: "organic",
    tab_id: tab.tabId,
    birth_year: call.birthYear,
  });
  // The same phone at once from a second run: the unique index refuses it.
  if (error?.code === "23505") return ok({ recorded: false, already_known: true });
  if (error) throw new Error(`lead insert: ${error.message}`);

  const branchId = branchIdOf(context.catalog, call.branch);
  if (branchId && !conversation.storedBranchId) {
    const { error: branchError } = await conversationsTable(db).update({ branch_id: branchId }).eq("id", conversation.id).is("branch_id", null);
    if (branchError) console.error("[service bot] storing the lead's branch failed:", branchError.message);
  }
  revalidatePath("/admin/leads");
  return ok({ recorded: true });
}

export async function runTool(context: BotContext, call: Exclude<ToolCall, { name: "hand_off" }>): Promise<ToolResult> {
  if (call.name === "get_catalog") return getCatalog(context, call.branch);
  if (call.name === "send_join_link") return sendJoinLink(context, call.branch, call.productId);
  return createLead(context, call);
}
