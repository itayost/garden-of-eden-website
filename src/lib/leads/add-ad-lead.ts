import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { typedFrom } from "@/lib/supabase/helpers";
import { sendFlowTemplate } from "@/lib/whatsapp/client";
import { webhookLeadVerdict, type ExistingLead } from "./webhook-duplicates";

export interface AdLeadInput {
  /**
   * The leads row's id, when the source fixes one (leadRowId): the same lead
   * sent twice then stays one row even without a readable phone.
   */
  id?: string;
  /** Whether only a copy in the same tab makes it a duplicate (isPerTabCampaign). */
  perTab: boolean;
  tabId: string;
  /** 972XXXXXXXXX, or null when the form's phone cannot be read. */
  phone: string | null;
  name: string;
  /** The other columns of the leads row. */
  fields: Record<string, unknown>;
}

export type AdLeadResult =
  | { status: "added"; leadId: string }
  /** leadId is null only when the other copy could not be read back. */
  | { status: "duplicate"; leadId: string | null }
  | { status: "failed" };

/**
 * Adds one ad lead to the leads page, unless its phone is already there
 * (webhookLeadVerdict), and sends a new phone the WhatsApp questionnaire.
 * The one path for the sheet's webhook and Meta's forms, so a lead that comes
 * through both is added, and messaged, once.
 */
export async function addAdLead(db: SupabaseClient, input: AdLeadInput): Promise<AdLeadResult> {
  const { id, perTab, tabId, phone, name, fields } = input;

  // Staff may keep one phone in several tabs, so read every match, newest first.
  const { data: existing, error: existingError } = phone
    ? await typedFrom(db, "leads").select("id, tab_id").eq("phone", phone).order("created_at", { ascending: false })
    : { data: [], error: null };
  if (existingError) {
    console.error("[ad leads] Duplicate check error:", existingError);
    return { status: "failed" };
  }
  const verdict = webhookLeadVerdict({ perTab, targetTabId: tabId, existing: (existing ?? []) as ExistingLead[] });
  if (verdict.duplicateOf) return { status: "duplicate", leadId: verdict.duplicateOf };

  const { data: added, error: insertError } = await typedFrom(db, "leads")
    .insert({ ...fields, ...(id ? { id } : {}), phone, name, tab_id: tabId })
    .select("id")
    .single();
  // The same lead or phone sent twice at once: the row's id or the per-tab
  // unique index refuses the second.
  if (insertError?.code === "23505") return { status: "duplicate", leadId: await winnerId(db, input) };
  if (insertError) {
    console.error("[ad leads] Insert error:", insertError);
    return { status: "failed" };
  }

  // A phone another tab already holds got the questionnaire when it first came in.
  if (phone && verdict.sendFlow) await sendQuestionnaire(db, added.id as string, phone, name);
  return { status: "added", leadId: added.id as string };
}

/** The row that was there first, by its id, else by its phone in the tab. */
async function winnerId(db: SupabaseClient, { id, tabId, phone }: AdLeadInput): Promise<string | null> {
  if (id) {
    const { data } = await typedFrom(db, "leads").select("id").eq("id", id).maybeSingle();
    if (data) return id;
  }
  if (!phone) return null;
  const { data } = await typedFrom(db, "leads").select("id").eq("tab_id", tabId).eq("phone", phone).maybeSingle();
  return (data?.id as string | undefined) ?? null;
}

/** Sends the WhatsApp questionnaire and logs it on the lead. Never throws: the lead is already in. */
async function sendQuestionnaire(db: SupabaseClient, leadId: string, phone: string, name: string): Promise<void> {
  try {
    const sent = await sendFlowTemplate(phone, name);
    if (!sent.success) {
      console.error("[ad leads] Flow send failed:", sent.error);
      return;
    }
    const { error } = await typedFrom(db, "lead_sent_messages").insert({
      lead_id: leadId,
      message_id: sent.messageId ?? null,
      message_type: "flow",
      campaign: "webhook_creation",
    });
    if (error) console.error("[ad leads] Failed to log sent message:", error);
  } catch (error) {
    console.error("[ad leads] Flow send error:", error);
  }
}
