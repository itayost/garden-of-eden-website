import { after, NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { safeEqualUtf8 } from "@/lib/security/safe-equal";
import { parseInboundMessages, verifyMetaSignature } from "@/lib/whatsapp/inbound";
import { recordInbound } from "@/features/service-bot/lib/record-inbound";
import { answerConversation } from "@/features/service-bot/lib/bot/respond";

/**
 * WhatsApp webhooks from Meta (our app > WhatsApp > Configuration, field
 * `messages`) for the system's number, WHATSAPP_PHONE_NUMBER_ID.
 *
 * GET is Meta's one-time check of the callback URL: it echoes hub.challenge
 * when hub.verify_token matches WHATSAPP_WEBHOOK_VERIFY_TOKEN.
 *
 * POST carries customer messages and status updates. The body must be signed
 * with WHATSAPP_APP_SECRET. Customer messages are stored before the answer,
 * and a failed write answers 500 so Meta delivers the webhook again; Meta's
 * message id is unique, so a second delivery adds nothing. After the answer,
 * the service bot replies to each conversation that got a new message
 * (features/service-bot/lib/bot/respond.ts), inside this function's minute.
 */

export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const expected = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN?.trim() ?? "";
  const token = params.get("hub.verify_token") ?? "";
  const challenge = params.get("hub.challenge") ?? "";
  if (params.get("hub.mode") !== "subscribe" || !expected || !safeEqualUtf8(token, expected)) {
    return new NextResponse("Forbidden", { status: 403 });
  }
  return new NextResponse(challenge, { status: 200, headers: { "Content-Type": "text/plain" } });
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const appSecret = process.env.WHATSAPP_APP_SECRET?.trim() ?? "";
  if (!verifyMetaSignature(rawBody, request.headers.get("x-hub-signature-256"), appSecret)) {
    console.error("[WhatsApp Webhook] signature mismatch");
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const messages = parseInboundMessages(payload, process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() ?? "");
  if (messages.length === 0) return NextResponse.json({ ok: true });

  let fresh: string[];
  try {
    fresh = await recordInbound(createAdminClient(), messages);
  } catch (error) {
    console.error("[WhatsApp Webhook] storing messages failed:", error);
    return NextResponse.json({ error: "Storing failed" }, { status: 500 });
  }
  after(() => Promise.all(fresh.map(answerConversation)));
  return NextResponse.json({ ok: true });
}
