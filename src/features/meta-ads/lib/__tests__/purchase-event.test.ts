import { createHash } from "crypto";
import { describe, expect, it } from "vitest";
import { metaCookie, purchaseEvent } from "../purchase-event";

const sha = (value: string) => createHash("sha256").update(value).digest("hex");

const order = {
  id: "0b0e1f6e-0000-4000-8000-000000000001",
  product_id: "0b0e1f6e-0000-4000-8000-000000000002",
  amount_ils: 450,
  payer_phone: "050-123-4567",
  email: " Parent@Example.com ",
  paid_at: "2026-12-22T10:00:00.000Z",
};
const signal = { fbp: "fb.1.1558571054389.1098115397", fbc: null, client_ip: "1.2.3.4", user_agent: "UA" };

describe("metaCookie", () => {
  it("keeps Meta's format and drops anything else", () => {
    expect(metaCookie("fb.1.1558571054389.1098115397")).toBe("fb.1.1558571054389.1098115397");
    expect(metaCookie("fb.2.1554763741205.IwAR0_a-b.AQ")).toBe("fb.2.1554763741205.IwAR0_a-b.AQ");
    expect(metaCookie("<script>")).toBeNull();
    expect(metaCookie(undefined)).toBeNull();
  });
});

describe("purchaseEvent", () => {
  const event = purchaseEvent(order, signal, "https://www.edengarden.co.il/join");

  it("hashes the parent's phone with its country code and the email in lower case", () => {
    expect(event.user_data.ph).toEqual([sha("972501234567")]);
    expect(event.user_data.em).toEqual([sha("parent@example.com")]);
  });

  it("names the order once, with what was paid", () => {
    expect(event.event_id).toBe(`purchase-${order.id}`);
    expect(event.event_time).toBe(Date.parse(order.paid_at) / 1000);
    expect(event.custom_data).toMatchObject({ currency: "ILS", value: 450, content_ids: [order.product_id] });
  });

  it("leaves out what the browser did not send", () => {
    expect(event.user_data).not.toHaveProperty("fbc");
    expect(purchaseEvent({ ...order, email: null }, signal, "x").user_data).not.toHaveProperty("em");
  });

  it("sends no readable phone or email", () => {
    expect(JSON.stringify(event)).not.toMatch(/1234567|example\.com/i);
  });
});
