import { describe, expect, it } from "vitest";
import { deliveryStatus, hasLeftQueue, type DeliveryRow } from "../delivery-status";

const SENT: DeliveryRow = {
  kind: "report",
  status: "sent",
  parentMessageId: "wamid.parent",
  parentSkipReason: null,
  playerMessageId: "wamid.player",
  playerSkipReason: null,
  parentOpened: false,
  playerOpened: false,
};

describe("deliveryStatus", () => {
  it("says a report not sent yet is waiting, with what it waits for", () => {
    expect(deliveryStatus({ ...SENT, status: "pending" })).toMatchObject({
      overall: "waiting",
      headline: "עוד לא נשלח",
      detail: "ממתין לאישור",
      failed: false,
      messages: [],
    });
    expect(deliveryStatus({ ...SENT, status: "held" })?.detail).toBe("מעוכב, ממתין לאישור");
    expect(deliveryStatus({ ...SENT, status: "approved" })?.detail).toBe("אושר, יישלח בחלון השליחה הבא");
  });

  it("says a report of a closed week was not sent", () => {
    expect(deliveryStatus({ ...SENT, status: "not_sent" })).toMatchObject({
      overall: "not_sent",
      headline: "לא נשלח",
      detail: "השבוע נסגר לפני שהדוח נשלח",
      failed: true,
    });
  });

  it("says sent when both messages went, with who opened it", () => {
    const status = deliveryStatus({ ...SENT, parentOpened: true });
    expect(status).toMatchObject({ overall: "sent", headline: "נשלח", failed: false });
    expect(status?.messages).toEqual([
      {
        who: "parent",
        state: "sent",
        text: "להורה: נשלח בוואטסאפ",
        opened: true,
        openedText: "ההורה פתח את הדוח",
        openedShort: "פתח",
      },
      {
        who: "player",
        state: "sent",
        text: "לשחקן: נשלח בוואטסאפ",
        opened: false,
        openedText: "השחקן עוד לא קרא",
        openedShort: "לא קרא",
      },
    ]);
  });

  it("says whether the link was opened only where there was a link to open", () => {
    // A message that did not go has nothing to open...
    const noPhone = deliveryStatus({ ...SENT, parentMessageId: null, parentSkipReason: "no_phone" });
    expect(noPhone?.messages[0]).toMatchObject({ openedText: null, openedShort: null });
    // ...but a player may have read it on the dashboard.
    const read = deliveryStatus({ ...SENT, playerMessageId: null, playerSkipReason: "same_phone", playerOpened: true });
    expect(read?.messages[1]).toMatchObject({ openedText: "השחקן קרא את הדוח", openedShort: "קרא" });
    // התגעגענו carries no link.
    const missed = deliveryStatus({ ...SENT, kind: "missed_you" });
    expect(missed?.messages[0]).toMatchObject({ openedText: null, openedShort: null });
    expect(deliveryStatus(SENT)?.messages[0]).toMatchObject({ openedText: "ההורה עוד לא פתח", openedShort: "לא פתח" });
  });

  it("does not count a skip that is not needed as a failure", () => {
    const adult = deliveryStatus({ ...SENT, parentMessageId: null, parentSkipReason: "adult" });
    expect(adult).toMatchObject({ overall: "sent", failed: false });
    expect(adult?.messages[0]).toMatchObject({ state: "not_needed", text: "להורה: לא נדרש" });

    const samePhone = deliveryStatus({ ...SENT, playerMessageId: null, playerSkipReason: "same_phone" });
    expect(samePhone).toMatchObject({ overall: "sent", failed: false });
    expect(samePhone?.messages[1].state).toBe("not_needed");
  });

  it("says partly sent when one message went and the other failed", () => {
    const status = deliveryStatus({ ...SENT, playerMessageId: null, playerSkipReason: "no_phone" });
    expect(status).toMatchObject({ overall: "partly", headline: "נשלח חלקית", failed: true });
    expect(status?.messages[1]).toMatchObject({ state: "failed", text: "לשחקן: לא נשלח, אין טלפון לשחקן" });
  });

  it("reads a failed send by the code before the colon", () => {
    const status = deliveryStatus({
      ...SENT,
      parentMessageId: null,
      parentSkipReason: "whatsapp_failed: (#131026) Message undeliverable",
      playerMessageId: null,
      playerSkipReason: "no_template",
    });
    expect(status).toMatchObject({
      overall: "not_sent",
      headline: "לא נשלח בוואטסאפ",
      detail: "השחקן רואה את הדוח באפליקציה",
      failed: true,
    });
    expect(status?.messages.map((m) => m.text)).toEqual([
      "להורה: לא נשלח, השליחה בוואטסאפ נכשלה",
      "לשחקן: לא נשלח, אין תבנית וואטסאפ לשחקן",
    ]);
  });

  it("leaves out the player's line when nothing was recorded for it (a report sent before players got one)", () => {
    const status = deliveryStatus({ ...SENT, playerMessageId: null });
    expect(status?.messages.map((m) => m.who)).toEqual(["parent"]);
    expect(status?.overall).toBe("sent");

    const read = deliveryStatus({ ...SENT, playerMessageId: null, playerOpened: true });
    expect(read?.messages[1]).toMatchObject({ state: "not_needed", openedText: "השחקן קרא את הדוח" });
    expect(read?.overall).toBe("sent");
  });

  it("names an unknown skip reason as unknown", () => {
    const status = deliveryStatus({ ...SENT, parentMessageId: null, parentSkipReason: "strange" });
    expect(status?.messages[0].text).toBe("להורה: לא נשלח, סיבה לא ידועה");
  });

  it("says a row left the queue once it was sent or its week closed", () => {
    expect(hasLeftQueue(deliveryStatus(SENT))).toBe(true);
    expect(hasLeftQueue(deliveryStatus({ ...SENT, status: "not_sent" }))).toBe(true);
    expect(hasLeftQueue(deliveryStatus({ ...SENT, status: "approved" }))).toBe(false);
    expect(hasLeftQueue(null)).toBe(false);
  });

  it("says unknown when nothing was recorded about the parent's message", () => {
    const status = deliveryStatus({ ...SENT, parentMessageId: null, playerMessageId: null });
    expect(status).toMatchObject({ overall: "unknown", headline: "לא נרשם אם נשלח", failed: false });
    expect(status?.messages[0]).toMatchObject({ state: "unknown", text: "להורה: לא נרשם אם נשלח" });
    // Another message that went makes it sent.
    expect(deliveryStatus({ ...SENT, parentMessageId: null })?.overall).toBe("sent");
  });

  it("gives התגעגענו the parent's message only", () => {
    const status = deliveryStatus({ ...SENT, kind: "missed_you", playerMessageId: null });
    expect(status?.messages.map((m) => m.who)).toEqual(["parent"]);
    expect(status?.overall).toBe("sent");

    const adult = deliveryStatus({ ...SENT, kind: "missed_you", parentMessageId: null, parentSkipReason: "adult" });
    expect(adult).toMatchObject({
      overall: "not_sent",
      headline: "לא נשלח בוואטסאפ",
      detail: "השחקן רואה את ההודעה באפליקציה",
      failed: false,
    });
  });

  it("has no delivery for the absent list", () => {
    expect(deliveryStatus({ ...SENT, kind: "absent", status: "listed" })).toBeNull();
  });
});
