import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { parseInboundMessages, verifyMetaSignature } from "@/lib/whatsapp/inbound";
import { recordInbound } from "@/features/service-bot/lib/record-inbound";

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
 * message id is unique, so a second delivery adds nothing.
 */

function sameText(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf-8");
  const right = Buffer.from(b, "utf-8");
  return left.length === right.length && timingSafeEqual(left, right);
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const expected = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN?.trim() ?? "";
  const token = params.get("hub.verify_token") ?? "";
  const challenge = params.get("hub.challenge") ?? "";
  if (params.get("hub.mode") !== "subscribe" || !expected || !sameText(token, expected)) {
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

  try {
    await recordInbound(createAdminClient(), messages);
  } catch (error) {
    console.error("[WhatsApp Webhook] storing messages failed:", error);
    return NextResponse.json({ error: "Storing failed" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
