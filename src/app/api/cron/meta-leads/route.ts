import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { DEFAULT_DAYS_BACK, MAX_DAYS_BACK, syncMetaLeads } from "@/features/meta-leads/lib/sync";

export const maxDuration = 120;

/**
 * Every 5 minutes: bring new leads from the Page's Meta forms to the leads
 * page. The webhook (/api/webhooks/meta-leads) does the same the moment a lead
 * arrives; this run catches what it misses. `?days=30` looks further back,
 * after an outage longer than the usual 3 days.
 */
export async function GET(request: NextRequest) {
  if (!process.env.CRON_SECRET) {
    console.error("[meta-leads] CRON_SECRET env var is not set");
    return NextResponse.json({ error: "Server misconfiguration" }, { status: 500 });
  }
  if (request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const asked = Number(request.nextUrl.searchParams.get("days"));
  const days = Number.isInteger(asked) && asked >= 1 && asked <= MAX_DAYS_BACK ? asked : DEFAULT_DAYS_BACK;
  try {
    const result = await syncMetaLeads(createAdminClient(), new Date(), days);
    if ("added" in result && result.added > 0) revalidatePath("/admin/leads");
    if ("added" in result && result.added + result.matched + result.failed > 0) console.log("[meta-leads]", result);
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    console.error("[meta-leads] run failed:", error);
    return NextResponse.json({ error: "Run failed" }, { status: 500 });
  }
}
