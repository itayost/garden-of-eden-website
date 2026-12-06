import { NextRequest, NextResponse } from "next/server";
import { runLevels } from "@/features/player-levels/lib/jobs/run-levels";
import { createAdminClient } from "@/lib/supabase/admin";
import { israelToday } from "@/lib/utils/tasks";

export const maxDuration = 300;

/**
 * The nightly level job (04:45 UTC, after the Arbox sync): counts finished
 * training weeks into the points ledger and refreshes each Trainee's week in
 * progress. No hour gate: every write is keyed or guarded, so a manual call
 * is safe.
 */
export async function GET(request: NextRequest) {
  if (!process.env.CRON_SECRET) {
    console.error("[player-levels] CRON_SECRET env var is not set");
    return NextResponse.json({ error: "Server misconfiguration" }, { status: 500 });
  }
  if (request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await runLevels(createAdminClient(), israelToday());
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    console.error("[player-levels] run failed:", error);
    return NextResponse.json({ error: "Run failed" }, { status: 500 });
  }
}
