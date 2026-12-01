import { describe, expect, it } from "vitest";
import { parentDelivery, playerDelivery, playerSkipLabel, SKIP_REASON_LABELS, skipLabel } from "../delivery";

const TODAY = "2026-11-20";

const BASE = {
  guardianPhone: "054-123-4567",
  guardianNotNeeded: false,
  birthdate: "2012-03-04",
  today: TODAY,
  templateConfigured: true,
};

describe("parentDelivery", () => {
  it("sends to the normalized number of a 17 year old's parent", () => {
    expect(parentDelivery({ ...BASE, birthdate: "2008-11-21" })).toEqual({
      send: true,
      phone: "+972541234567",
    });
  });

  it("gives adult for an 18 year old whose birthday is today", () => {
    expect(parentDelivery({ ...BASE, birthdate: "2008-11-20" })).toEqual({ send: false, reason: "adult" });
  });

  it("sends when the birthdate is unknown", () => {
    expect(parentDelivery({ ...BASE, birthdate: null })).toEqual({ send: true, phone: "+972541234567" });
  });

  it("gives adult when no parent is needed", () => {
    expect(parentDelivery({ ...BASE, birthdate: null, guardianNotNeeded: true })).toEqual({
      send: false,
      reason: "adult",
    });
  });

  it("gives no_phone for a blank or unparsable phone", () => {
    expect(parentDelivery({ ...BASE, guardianPhone: null })).toEqual({ send: false, reason: "no_phone" });
    expect(parentDelivery({ ...BASE, guardianPhone: "   " })).toEqual({ send: false, reason: "no_phone" });
    expect(parentDelivery({ ...BASE, guardianPhone: "12345" })).toEqual({ send: false, reason: "no_phone" });
  });

  it("gives no_template when the template is not configured", () => {
    expect(parentDelivery({ ...BASE, templateConfigured: false })).toEqual({
      send: false,
      reason: "no_template",
    });
  });

  it("says adult before no_phone, and no_phone before no_template", () => {
    expect(
      parentDelivery({ ...BASE, guardianNotNeeded: true, guardianPhone: null, templateConfigured: false }),
    ).toEqual({ send: false, reason: "adult" });
    expect(parentDelivery({ ...BASE, guardianPhone: null, templateConfigured: false })).toEqual({
      send: false,
      reason: "no_phone",
    });
  });
});

describe("skipLabel", () => {
  it("labels every stored reason in Hebrew", () => {
    expect(skipLabel("no_template")).toBe(SKIP_REASON_LABELS.no_template);
    expect(skipLabel("no_phone")).toBe("אין טלפון של הורה");
    expect(skipLabel("adult")).toBe("מעל גיל 18");
  });

  it("labels a WhatsApp failure stored with its error", () => {
    expect(skipLabel("whatsapp_failed: (#131026) Message undeliverable")).toBe("השליחה בוואטסאפ נכשלה");
    expect(skipLabel("whatsapp_failed")).toBe("השליחה בוואטסאפ נכשלה");
  });

  it("gives null for no reason or an unknown one", () => {
    expect(skipLabel(null)).toBeNull();
    expect(skipLabel("")).toBeNull();
    expect(skipLabel("something_else")).toBeNull();
  });
});

describe("playerDelivery", () => {
  const PLAYER = { playerPhone: "052-765-4321", parentPhone: "+972541234567", templateConfigured: true };

  it("sends to the player's normalized number", () => {
    expect(playerDelivery(PLAYER)).toEqual({ send: true, phone: "+972527654321" });
  });

  it("sends when no parent message goes out", () => {
    expect(playerDelivery({ ...PLAYER, parentPhone: null })).toEqual({ send: true, phone: "+972527654321" });
  });

  it("gives same_phone when the parent message goes to the same number, however it is written", () => {
    expect(playerDelivery({ ...PLAYER, playerPhone: "054-1234567" })).toEqual({ send: false, reason: "same_phone" });
    expect(playerDelivery({ ...PLAYER, playerPhone: "+972 54 123 4567" })).toEqual({
      send: false,
      reason: "same_phone",
    });
  });

  it("gives no_phone for a blank or unparsable phone", () => {
    expect(playerDelivery({ ...PLAYER, playerPhone: null })).toEqual({ send: false, reason: "no_phone" });
    expect(playerDelivery({ ...PLAYER, playerPhone: "12345" })).toEqual({ send: false, reason: "no_phone" });
  });

  it("gives no_template when the player template is not configured", () => {
    expect(playerDelivery({ ...PLAYER, templateConfigured: false })).toEqual({ send: false, reason: "no_template" });
  });

  it("says no_phone before same_phone, and same_phone before no_template", () => {
    expect(playerDelivery({ ...PLAYER, playerPhone: null, templateConfigured: false })).toEqual({
      send: false,
      reason: "no_phone",
    });
    expect(playerDelivery({ ...PLAYER, playerPhone: "0541234567", templateConfigured: false })).toEqual({
      send: false,
      reason: "same_phone",
    });
  });
});

describe("playerSkipLabel", () => {
  it("labels every stored reason in Hebrew", () => {
    expect(playerSkipLabel("no_phone")).toBe("אין טלפון לשחקן");
    expect(playerSkipLabel("same_phone")).toBe("לשחקן אותו מספר כמו להורה");
    expect(playerSkipLabel("no_template")).toBe("אין תבנית וואטסאפ לשחקן");
    expect(playerSkipLabel("whatsapp_failed: (#131026) Message undeliverable")).toBe("השליחה לשחקן נכשלה");
  });

  it("gives null for no reason or an unknown one", () => {
    expect(playerSkipLabel(null)).toBeNull();
    expect(playerSkipLabel("adult")).toBeNull();
  });
});
