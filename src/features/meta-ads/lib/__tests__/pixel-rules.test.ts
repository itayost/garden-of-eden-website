import { describe, expect, it } from "vitest";
import { clickEvent, pixelAllowedAt, pixelIdFrom, referrerAllowed } from "../pixel-rules";

const ORIGIN = "https://www.edengarden.co.il";

describe("pixelIdFrom", () => {
  it("takes a numeric id and nothing else", () => {
    expect(pixelIdFrom(" 1127513785576140 ")).toBe("1127513785576140");
    expect(pixelIdFrom(undefined)).toBeNull();
    expect(pixelIdFrom("")).toBeNull();
    expect(pixelIdFrom("off")).toBeNull();
  });
});

describe("pixelAllowedAt", () => {
  it("allows the public selling pages", () => {
    for (const path of ["/", "/kiryat-ata", "/kadurglan360", "/join"]) {
      expect(pixelAllowedAt(path, "?utm_source=ig&fbclid=abc")).toBe(true);
    }
  });

  it("refuses private pages", () => {
    for (const path of ["/dashboard", "/admin", "/report/x.y.z", "/join/pay/1", "/join/agreement/1", "/join/success", "/auth/login"]) {
      expect(pixelAllowedAt(path, "")).toBe(false);
    }
  });

  it("refuses a renewal link, whose address holds a token", () => {
    expect(pixelAllowedAt("/join", "?renew=token")).toBe(false);
  });
});

describe("referrerAllowed", () => {
  it("allows no referrer, other sites and our public pages", () => {
    expect(referrerAllowed("", ORIGIN)).toBe(true);
    expect(referrerAllowed("https://l.instagram.com/", ORIGIN)).toBe(true);
    expect(referrerAllowed(`${ORIGIN}/kiryat-ata`, ORIGIN)).toBe(true);
  });

  it("refuses our private pages and an address it cannot read", () => {
    expect(referrerAllowed(`${ORIGIN}/report/player.1.2.mac`, ORIGIN)).toBe(false);
    expect(referrerAllowed(`${ORIGIN}/join?renew=token`, ORIGIN)).toBe(false);
    expect(referrerAllowed("not a url", ORIGIN)).toBe(false);
  });
});

describe("clickEvent", () => {
  it("names WhatsApp, phone and Skool links", () => {
    expect(clickEvent("https://wa.me/972549321945?text=hi")).toBe("Contact");
    expect(clickEvent("tel:+972525779446")).toBe("Contact");
    expect(clickEvent("https://www.skool.com/kadurglan?utm_source=ig")).toBe("Lead");
  });

  it("ignores every other link", () => {
    expect(clickEvent(`${ORIGIN}/join?branch=haifa`)).toBeNull();
    expect(clickEvent("https://notwa.me/1")).toBeNull();
    expect(clickEvent("")).toBeNull();
  });
});
