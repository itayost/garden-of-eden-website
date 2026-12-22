import { after, NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { safeEqualUtf8 } from "@/lib/security/safe-equal";
import { verifyMetaSignature } from "@/lib/whatsapp/inbound";
import { hasNewLead } from "@/features/meta-leads/lib/leadgen-event";
import { syncMetaLeads } from "@/features/meta-leads/lib/sync";

export const maxDuration = 120;

/**
 * Page webhooks from Meta (our app > Webhooks > Page, field `leadgen`): a
 * family sent one of the Page's forms.
 *
 * GET is Meta's one-time check of the callback URL, against
 * META_LEADS_VERIFY_TOKEN. POST must be signed with the app's secret, the one
 * the WhatsApp webhook uses (it is the same Meta app). The payload holds only
 * ids, so it just starts the read the cron makes every 5 minutes; a read that
 * fails here is made up by the next cron run.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const expected = process.env.META_LEADS_VERIFY_TOKEN?.trim() ?? "";
  const token = params.get("hub.verify_token") ?? "";
  if (params.get("hub.mode") !== "subscribe" || !expected || !safeEqualUtf8(token, expected)) {
    return new NextResponse("Forbidden", { status: 403 });
  }
  return new NextResponse(params.get("hub.challenge") ?? "", { status: 200, headers: { "Content-Type": "text/plain" } });
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const appSecret = process.env.WHATSAPP_APP_SECRET?.trim() ?? "";
  if (!verifyMetaSignature(rawBody, request.headers.get("x-hub-signature-256"), appSecret)) {
    console.error("[meta-leads webhook] signature mismatch");
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }
  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (hasNewLead(payload)) {
    after(async () => {
      try {
        const result = await syncMetaLeads(createAdminClient(), new Date());
        if ("added" in result && result.added > 0) revalidatePath("/admin/leads");
        console.log("[meta-leads webhook]", result);
      } catch (error) {
        console.error("[meta-leads webhook] run failed:", error);
      }
    });
  }
  return NextResponse.json({ ok: true });
}
