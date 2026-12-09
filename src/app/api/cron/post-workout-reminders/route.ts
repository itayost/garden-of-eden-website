import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getIsraelTime } from "@/lib/utils/israel-time";
import { reminderWindowOpen } from "@/features/post-workout-reminders/lib/due";
import { sendPostWorkoutReminders } from "@/features/post-workout-reminders/lib/send";

export const maxDuration = 120;

/**
 * Every 10 minutes, 5 minutes after the auto clock-out: remind the trainees of
 * coaches who are done for the day to fill the post-workout form. Only inside
 * `reminderWindowOpen()`; `?force=1` runs outside it.
 */
export async function GET(request: NextRequest) {
  if (!process.env.CRON_SECRET) {
    console.error("[post-workout-reminders] CRON_SECRET env var is not set");
    return NextResponse.json({ error: "Server misconfiguration" }, { status: 500 });
  }
  if (request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const israelTime = getIsraelTime(now);
  const force = request.nextUrl.searchParams.get("force") === "1";
  if (!force && !reminderWindowOpen(israelTime)) {
    return NextResponse.json({ success: true, action: "skipped", reason: "outside_window" });
  }

  try {
    const result = await sendPostWorkoutReminders(createAdminClient(), israelTime.dateStr, now);
    if ("sent" in result && result.due > 0) console.log("[post-workout-reminders]", result);
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    console.error("[post-workout-reminders] fatal:", error);
    return NextResponse.json({ error: "Run failed" }, { status: 500 });
  }
}
