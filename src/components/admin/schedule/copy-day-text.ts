import { toast } from "sonner";

import { buildScheduleWhatsAppText } from "@/lib/utils/schedule-text";
import type { ScheduleSlot } from "@/types/schedule";

/**
 * Copies the day as the WhatsApp message the admin used to type by hand.
 * The slots are the source of truth; the message is generated output.
 */
export async function copyDayText(slots: ScheduleSlot[]) {
  const text = buildScheduleWhatsAppText(slots);
  if (!text) {
    toast.error("אין לוח להעתיק");
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    toast.success("הלוח הועתק, אפשר להדביק בוואטסאפ");
  } catch {
    toast.error("ההעתקה נכשלה");
  }
}
