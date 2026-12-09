import { callWhatsAppAPI, getConfig, type WhatsAppResult } from "./api";
import { templateMessage } from "./template-message";

const templateName = () => process.env.WHATSAPP_POST_WORKOUT_TEMPLATE_NAME?.trim() || null;

/** Whether the reminder template is named; until then no reminder is claimed or sent. */
export function postWorkoutTemplateConfigured(): boolean {
  return templateName() !== null;
}

/**
 * The post-workout form reminder: Meta-approved template
 * WHATSAPP_POST_WORKOUT_TEMPLATE_NAME with body parameter {{1}} the
 * trainee's first name, and a fixed URL button to the form.
 */
export async function sendPostWorkoutReminder(phone: string, params: { firstName: string }): Promise<WhatsAppResult> {
  const name = templateName();
  if (!name) return { success: false, error: "WHATSAPP_POST_WORKOUT_TEMPLATE_NAME not configured" };
  const { token, phoneNumberId } = getConfig();
  return callWhatsAppAPI(phoneNumberId, token, templateMessage(phone, name, [params.firstName]));
}
