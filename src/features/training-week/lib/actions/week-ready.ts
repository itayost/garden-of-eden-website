"use server";

import { waitUntil } from "@vercel/functions";

import { verifyAdminOrTrainer } from "@/lib/actions/shared";
import { checkRateLimit } from "@/lib/rate-limit";
import { assertTraineeInScope } from "@/lib/actions/shared/assert-trainee";
import { createAdminClient } from "@/lib/supabase/admin";
import { firstNameOf } from "@/lib/utils/profile";
import { israelToday } from "@/lib/utils/tasks";
import { formatPhoneToInternational, isValidDateString, isValidUUID } from "@/lib/validations/common";
import { sendWeekReady, weekReadyTemplateConfigured } from "@/lib/whatsapp/plan-templates";
import { waShareUrl } from "@/lib/whatsapp/share";
import { weekReadyMessage, weekReadyText } from "../week-ready";

type WeekReadyResult =
  | { success: true; sent: true }
  | { success: true; sent: false; shareUrl: string }
  | { error: string };

/**
 * "השבוע מוכן" (online track, stage 3): tells the trainee on WhatsApp that
 * the coach finished the week of `day` (the day open in the builder). Sends the template to the login phone when
 * WHATSAPP_WEEK_READY_TEMPLATE_NAME is set; until Meta approves it, returns a
 * wa.me link with the same words for the coach to send by hand. Staff in the
 * trainee's scope only.
 */
export async function weekReadyAction(traineeId: string, day: string): Promise<WeekReadyResult> {
  const { error: authError } = await verifyAdminOrTrainer();
  if (authError) return { error: authError };
  if (!isValidUUID(traineeId)) return { error: "מזהה מתאמן לא תקין" };
  if (!isValidDateString(day)) return { error: "תאריך לא תקין" };
  const scopeError = await assertTraineeInScope(traineeId);
  if (scopeError) return { error: scopeError };

  // Service role: trainers may not read a trainee's profile or auth row.
  const db = createAdminClient();
  const [{ data: profile, error: profileError }, { data: auth, error: authReadError }] = await Promise.all([
    db.from("profiles").select("full_name").eq("id", traineeId).is("deleted_at", null).maybeSingle(),
    db.auth.admin.getUserById(traineeId),
  ]);
  if (profileError || authReadError) {
    console.error("weekReadyAction read failed:", profileError ?? authReadError);
    return { error: "שגיאה בטעינת פרטי המתאמן" };
  }
  if (!profile) return { error: "המתאמן לא נמצא" };
  if (!auth.user?.phone) return { error: "אין למתאמן טלפון בחשבון" };
  const phone = formatPhoneToInternational(auth.user.phone);

  const firstName = firstNameOf(profile.full_name);
  const message = weekReadyMessage(day, israelToday());
  const manual = { success: true, sent: false, shareUrl: waShareUrl(phone, weekReadyText(firstName, message)) } as const;
  if (!weekReadyTemplateConfigured()) return manual;

  const limit = await checkRateLimit(`week-ready:${traineeId}`, "week_ready");
  waitUntil(limit.pending);
  if (limit.rateLimited) return { error: "כבר נשלחה למתאמן הודעה היום" };

  const result = await sendWeekReady(phone, { firstName, ...message }).catch((error: unknown) => ({
    success: false as const,
    error: error instanceof Error ? error.message : String(error),
  }));
  if (!result.success) {
    console.error("weekReadyAction send failed:", result.error);
    return manual;
  }
  return { success: true, sent: true };
}
