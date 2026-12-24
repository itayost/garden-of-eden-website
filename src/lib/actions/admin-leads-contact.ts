"use server";

import { createClient } from "@/lib/supabase/server";
import { typedFrom } from "@/lib/supabase/helpers";
import { verifyAdminOrTrainer } from "@/lib/actions/shared";
import { NO_CALLBACK } from "@/lib/leads/callback";
import { revalidateLeads } from "@/lib/leads/revalidate";
import { contactLogSchema, type ContactLogInput } from "@/lib/validations/leads";
import { isValidUUID } from "@/lib/validations/common";
import type { LeadContactLog } from "@/types/leads";
import { setLeadCallbackAction } from "./admin-leads-callback";

type ActionResult =
  | { success: true }
  | { error: string; fieldErrors?: Record<string, string[]> };

/**
 * Add a contact log entry for a lead. Talking to the lead closes the reminder
 * to call back, whoever documents it; "לא ענה" keeps it, and "חזרה" moves it to
 * the day that was picked.
 */
export async function addContactLogAction(input: ContactLogInput): Promise<ActionResult> {
  const { error: authError, user } = await verifyAdminOrTrainer();
  if (authError) return { error: authError };

  const validated = contactLogSchema.safeParse(input);
  if (!validated.success) {
    return {
      error: "אימות נתונים נכשל",
      fieldErrors: validated.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const { lead_id, contact_type, rep, notes, outcome, callback } = validated.data;

  // First, so an entry is never filed with its promised day lost.
  if (outcome === "callback" && callback) {
    const set = await setLeadCallbackAction(lead_id, { ...callback, note: notes || null });
    if ("error" in set) return set;
  }

  const supabase = await createClient();

  // author_id lets a later entry by the same staff member close their call
  // reminder for this lead (src/features/call-reminders).
  const { error } = await typedFrom(supabase, "lead_contact_log").insert({
    author_id: user!.id,
    lead_id,
    contact_type,
    rep: rep || null,
    notes: notes || null,
    outcome: outcome || null,
  });

  if (error) {
    console.error("Add contact log error:", error);
    return { error: "שגיאה בהוספת רישום יצירת קשר" };
  }

  if (contact_type !== "message_sent" && outcome !== "no_answer" && outcome !== "callback") {
    const { error: closeError } = await typedFrom(supabase, "leads")
      .update(NO_CALLBACK)
      .eq("id", lead_id)
      .not("callback_on", "is", null);
    // The entry is saved; the reminder stays on the board and has its own close button.
    if (closeError) console.error("Close callback after contact error:", closeError);
  }

  revalidateLeads();

  return { success: true };
}

/**
 * Get contact log entries for a lead
 */
export async function getContactLogAction(
  leadId: string
): Promise<{ items: LeadContactLog[] } | { error: string }> {
  const { error: authError } = await verifyAdminOrTrainer();
  if (authError) return { error: authError };

  if (!isValidUUID(leadId)) return { error: "מזהה לא תקין" };

  const supabase = await createClient();

  const { data, error } = await typedFrom(supabase, "lead_contact_log")
    .select("*")
    .eq("lead_id", leadId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Get contact log error:", error);
    return { error: "שגיאה בטעינת יומן קשר" };
  }

  return { items: (data as LeadContactLog[]) || [] };
}
