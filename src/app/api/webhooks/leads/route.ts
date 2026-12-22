import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { timingSafeEqual } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { typedFrom } from "@/lib/supabase/helpers";
import { leadWebhookSchema } from "@/lib/validations/leads";
import { addAdLead } from "@/lib/leads/add-ad-lead";
import { isPerTabCampaign } from "@/lib/leads/webhook-duplicates";
import { tabByName, tabBySlug } from "@/lib/leads/webhook-tab";

/**
 * Leads Webhook Handler
 *
 * External webhook for lead creation from Zapier, landing pages, etc.
 * Authenticates via x-api-key header, validates payload with Zod,
 * picks the tab (tab_slug, else tab_name, found or made, else the default),
 * refuses a duplicate (a phone in any tab, or in the same tab for a tab with
 * its own campaign: webhookLeadVerdict), and inserts into the leads table
 * (addAdLead, shared with Meta's forms).
 */
export async function POST(request: NextRequest) {
  try {
    // Verify API key with timing-safe comparison
    const apiKey = request.headers.get("x-api-key");
    const expectedKey = process.env.LEADS_WEBHOOK_API_KEY?.trim();
    if (!apiKey || !expectedKey) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    try {
      const a = Buffer.from(apiKey, "utf-8");
      const b = Buffer.from(expectedKey, "utf-8");
      if (a.length !== b.length || !timingSafeEqual(a, b)) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    } catch {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Parse and validate body
    const rawBody = await request.json();
    const parseResult = leadWebhookSchema.safeParse(rawBody);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: "Invalid payload", details: parseResult.error.issues },
        { status: 400 }
      );
    }

    const {
      phone,
      name,
      is_from_haifa,
      note,
      source,
      tab_slug,
      tab_name,
      club,
      birth_year,
      additional_info,
      preferred_location,
    } = parseResult.data;
    const supabase = createAdminClient();

    // tab_slug names a tab; else tab_name finds or makes one; else the
    // acquisition source's tab; else the default tab.
    const byName = !tab_slug && !!tab_name;
    const requestedSlug = tab_slug ?? (byName ? null : source ?? null);

    let tab_id: string;
    if (byName) {
      const tab = await tabByName(supabase, tab_name!);
      if ("error" in tab) {
        return NextResponse.json({ error: tab.error }, { status: tab.status });
      }
      if (tab.created) revalidatePath("/admin/leads");
      tab_id = tab.tabId;
    } else if (requestedSlug) {
      const tab = await tabBySlug(supabase, requestedSlug);
      if ("error" in tab) {
        return NextResponse.json({ error: tab.error }, { status: tab.status });
      }
      tab_id = tab.tabId;
    } else {
      const { data: defaultTab } = await typedFrom(supabase, "lead_tabs")
        .select("id")
        .eq("is_default", true)
        .is("deleted_at", null)
        .maybeSingle();
      if (!defaultTab) {
        return NextResponse.json(
          { error: "No default tab configured" },
          { status: 500 },
        );
      }
      tab_id = defaultTab.id as string;
    }

    // An ad lead whose phone is already in any tab is not added again; a tab
    // with its own campaign refuses only a second copy in that tab. `source`
    // records the acquisition channel and is independent of `tab_id` (the
    // organizational bucket). Webhook traffic defaults to "paid" because
    // that's the dominant channel; callers can send `source: "organic"`.
    const result = await addAdLead(supabase, {
      perTab: isPerTabCampaign({ slug: requestedSlug, byName }),
      tabId: tab_id,
      phone,
      name,
      fields: {
        is_from_haifa,
        note: note || null,
        source: source ?? "paid",
        club: club || null,
        birth_year: birth_year ?? null,
        additional_info: additional_info || null,
        // Sent only when the sheet has the column, so a lead without it never
        // depends on the column existing.
        ...(preferred_location ? { preferred_location } : {}),
      },
    });

    if (result.status === "failed") {
      return NextResponse.json({ error: "Failed to create lead" }, { status: 500 });
    }
    if (result.status === "duplicate") {
      return NextResponse.json(
        { error: "Lead already exists", ...(result.leadId ? { leadId: result.leadId } : {}) },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { success: true, leadId: result.leadId },
      { status: 201 }
    );
  } catch (error) {
    console.error("[Leads Webhook] Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
