import { createHmac } from "crypto";
import { describe, expect, it } from "vitest";
import { parseInboundMessages, verifyMetaSignature } from "../inbound";

const SECRET = "app-secret";
const BOT_NUMBER = "794819540390871";

function sign(body: string, secret = SECRET): string {
  return `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`;
}

function payload(messages: unknown[], opts: { phoneNumberId?: string; contacts?: unknown[]; field?: string } = {}) {
  return {
    object: "whatsapp_business_account",
    entry: [
      {
        id: "1513715149881245",
        changes: [
          {
            field: opts.field ?? "messages",
            value: {
              messaging_product: "whatsapp",
              metadata: { display_phone_number: "972549321945", phone_number_id: opts.phoneNumberId ?? BOT_NUMBER },
              contacts: opts.contacts ?? [{ profile: { name: "דנה" }, wa_id: "972501234567" }],
              messages,
            },
          },
        ],
      },
    ],
  };
}

const text = (id: string, body: string, from = "972501234567") => ({
  from,
  id,
  timestamp: "1765641600",
  type: "text",
  text: { body },
});

describe("verifyMetaSignature", () => {
  it("accepts the body Meta signed with the app secret", () => {
    const body = JSON.stringify(payload([text("wamid.1", "שלום")]));
    expect(verifyMetaSignature(body, sign(body), SECRET)).toBe(true);
  });

  it("refuses a changed body, another secret, a missing or malformed header", () => {
    const body = JSON.stringify(payload([text("wamid.1", "שלום")]));
    expect(verifyMetaSignature(`${body} `, sign(body), SECRET)).toBe(false);
    expect(verifyMetaSignature(body, sign(body, "other"), SECRET)).toBe(false);
    expect(verifyMetaSignature(body, null, SECRET)).toBe(false);
    expect(verifyMetaSignature(body, "sha1=abc", SECRET)).toBe(false);
    expect(verifyMetaSignature(body, "sha256=zz", SECRET)).toBe(false);
  });

  it("refuses everything when no secret is set", () => {
    const body = "{}";
    expect(verifyMetaSignature(body, sign(body, ""), "")).toBe(false);
  });
});

describe("parseInboundMessages", () => {
  it("reads a text message with the sender's profile name and Meta's time", () => {
    expect(parseInboundMessages(payload([text("wamid.1", "כמה עולה כרטיסייה?")]), BOT_NUMBER)).toEqual([
      {
        waMessageId: "wamid.1",
        phone: "972501234567",
        contactName: "דנה",
        kind: "text",
        body: "כמה עולה כרטיסייה?",
        sentAt: "2025-12-13T16:00:00.000Z",
      },
    ]);
  });

  it("leaves out another number's events, status updates and reactions", () => {
    expect(parseInboundMessages(payload([text("wamid.1", "x")], { phoneNumberId: "other" }), BOT_NUMBER)).toEqual([]);
    expect(parseInboundMessages(payload([text("wamid.1", "x")], { field: "account_update" }), BOT_NUMBER)).toEqual([]);
    const reaction = { from: "972501234567", id: "wamid.2", timestamp: "1765641600", type: "reaction", reaction: { emoji: "x" } };
    expect(parseInboundMessages(payload([reaction]), BOT_NUMBER)).toEqual([]);
    const statusOnly = payload([]);
    expect(parseInboundMessages(statusOnly, BOT_NUMBER)).toEqual([]);
  });

  it("reads the words of buttons, list replies and media captions, and names a flow reply without its data", () => {
    const base = { from: "972501234567", timestamp: "1765641600" };
    const parsed = parseInboundMessages(
      payload([
        { ...base, id: "a", type: "button", button: { text: "כן", payload: "yes" } },
        { ...base, id: "b", type: "interactive", interactive: { type: "list_reply", list_reply: { id: "1", title: "קריית אתא" } } },
        { ...base, id: "c", type: "image", image: { caption: "הקבלה", id: "media" } },
        { ...base, id: "d", type: "audio", audio: { id: "media" } },
        { ...base, id: "e", type: "interactive", interactive: { type: "nfm_reply", nfm_reply: { response_json: "{}" } } },
      ]),
      BOT_NUMBER,
    );
    expect(parsed.map((m) => [m.kind, m.body])).toEqual([
      ["button", "כן"],
      ["interactive", "קריית אתא"],
      ["image", "הקבלה"],
      ["audio", null],
      ["flow_reply", null],
    ]);
  });

  it("skips a malformed message and keeps the rest", () => {
    const parsed = parseInboundMessages(
      payload([{ id: "x", type: "text" }, { from: "abc", id: "y", timestamp: "1", type: "text", text: { body: "x" } }, text("ok", "fine")]),
      BOT_NUMBER,
    );
    expect(parsed.map((m) => m.waMessageId)).toEqual(["ok"]);
  });

  it("cuts a body past 4096 characters and an empty one to null", () => {
    const [long] = parseInboundMessages(payload([text("a", "א".repeat(5000))]), BOT_NUMBER);
    expect(long.body).toHaveLength(4096);
    const [blank] = parseInboundMessages(payload([text("b", "   ")]), BOT_NUMBER);
    expect(blank.body).toBeNull();
  });

  it("never splits an emoji when cutting, and drops NUL", () => {
    const [cut] = parseInboundMessages(payload([text("a", "א".repeat(4095) + "\u{1F600}\u{1F600}")]), BOT_NUMBER);
    expect(Array.from(cut.body ?? "")).toHaveLength(4096);
    expect(cut.body?.endsWith("\u{1F600}")).toBe(true);
    const [nul] = parseInboundMessages(payload([text("b", "שלום\u0000")]), BOT_NUMBER);
    expect(nul.body).toBe("שלום");
  });

  it("skips a message whose time cannot be a date", () => {
    const parsed = parseInboundMessages(
      payload([
        { from: "972501234567", id: "far", timestamp: "99999999999999", type: "text", text: { body: "x" } },
        text("ok", "fine"),
      ]),
      BOT_NUMBER,
    );
    expect(parsed.map((m) => m.waMessageId)).toEqual(["ok"]);
  });

  it("answers nothing for a body that is not a WhatsApp payload", () => {
    expect(parseInboundMessages(null, BOT_NUMBER)).toEqual([]);
    expect(parseInboundMessages({ entry: "x" }, BOT_NUMBER)).toEqual([]);
    expect(parseInboundMessages(payload([text("a", "x")]), "")).toEqual([]);
  });
});
