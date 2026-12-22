import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { reportLeadStages } from "@/features/meta-leads/lib/report-stages";

export const maxDuration = 120;

/** Every hour: tell Meta which leads of its forms turned serious or became customers. */
export async function GET(request: NextRequest) {
  if (!process.env.CRON_SECRET) {
    console.error("[meta-lead-stages] CRON_SECRET env var is not set");
    return NextResponse.json({ error: "Server misconfiguration" }, { status: 500 });
  }
  if (request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await reportLeadStages(createAdminClient(), new Date());
    if ("due" in result && result.due > 0) console.log("[meta-lead-stages]", result);
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    console.error("[meta-lead-stages] run failed:", error);
    return NextResponse.json({ error: "Run failed" }, { status: 500 });
  }
}
