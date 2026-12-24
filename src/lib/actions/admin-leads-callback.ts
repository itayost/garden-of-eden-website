"use server";

import { createClient } from "@/lib/supabase/server";
import { typedFrom } from "@/lib/supabase/helpers";
import { verifyAdminOrTrainer } from "@/lib/actions/shared";
import {
  callbackColumns,
  callbackProblem,
  NO_CALLBACK,
  type CallbackInput,
} from "@/lib/leads/callback";
import { revalidateLeads } from "@/lib/leads/revalidate";
import { israelToday } from "@/lib/utils/tasks";
import { isValidUUID } from "@/lib/validations/common";
import { callbackSchema } from "@/lib/validations/leads";
import { OPEN_LEAD_STATUSES } from "@/types/leads";

type ActionResult = { success: true } | { error: string };

/** Sets the lead's reminder, or moves it: a lead has one. */
export async function setLeadCallbackAction(leadId: string, input: CallbackInput): Promise<ActionResult> {
  const { error: authError, user } = await verifyAdminOrTrainer();
  if (authError) return { error: authError };
  if (!isValidUUID(leadId)) return { error: "מזהה לא תקין" };

  const parsed = callbackSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const now = new Date();
  const problem = callbackProblem(parsed.data.on, israelToday(now));
  if (problem) return { error: problem };

  const { data, error } = await typedFrom(await createClient(), "leads")
    .update(callbackColumns(parsed.data, user!.id, now))
    .eq("id", leadId)
    .in("status", OPEN_LEAD_STATUSES)
    .select("id")
    .maybeSingle();
  if (error) {
    console.error("Set lead callback error:", error);
    return { error: "שגיאה בשמירת התזכורת" };
  }
  if (!data) return { error: "אפשר לקבוע תזכורת רק לליד פתוח. שנו קודם את הסטטוס" };

  revalidateLeads();
  return { success: true };
}

/** Closes the reminder without documenting a call. */
export async function closeLeadCallbackAction(leadId: string): Promise<ActionResult> {
  const { error: authError } = await verifyAdminOrTrainer();
  if (authError) return { error: authError };
  if (!isValidUUID(leadId)) return { error: "מזהה לא תקין" };

  const { error } = await typedFrom(await createClient(), "leads").update(NO_CALLBACK).eq("id", leadId);
  if (error) {
    console.error("Close lead callback error:", error);
    return { error: "שגיאה בסגירת התזכורת" };
  }

  revalidateLeads();
  return { success: true };
}
