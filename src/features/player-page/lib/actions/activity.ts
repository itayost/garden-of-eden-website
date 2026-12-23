"use server";

import { verifyAdmin } from "@/lib/actions/shared";
import { isValidUUID } from "@/lib/validations/common";
import { loadActivity, type ActivityPage } from "../load-activity";

/** PostgREST answers at most this many rows. */
const MAX_ROWS = 1000;

/** The user's newest `limit` history rows, for the history's "עוד" button. Admins only. */
export async function getActivityAction(
  userId: string,
  limit: number,
): Promise<{ success: true; data: ActivityPage } | { error: string }> {
  const { error } = await verifyAdmin();
  if (error) return { error };
  if (!isValidUUID(userId) || !Number.isInteger(limit) || limit < 1) return { error: "קלט לא תקין" };
  const page = await loadActivity(userId, Math.min(limit, MAX_ROWS));
  return page ? { success: true, data: page } : { error: "שגיאה בטעינת ההיסטוריה" };
}
