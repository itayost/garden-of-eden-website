import { describe, expect, it } from "vitest";
import { contactLabel, type PhoneMatches } from "../contacts";
import { staffReplyGreeting, staffReplyText } from "../staff-reply";

const none: PhoneMatches = { trainees: [], children: [], leads: [] };
const PHONE = "972501234567";

describe("contactLabel", () => {
  it("names a trainee by the login phone first", () => {
    const matches = { ...none, trainees: [{ phone: "+972501234567", full_name: "דני כהן" }], leads: [{ phone: PHONE, name: "ליד" }] };
    expect(contactLabel(PHONE, "Dani", matches)).toEqual({ name: "דני כהן", kind: "trainee", localPhone: "0501234567" });
  });

  it("names a parent by the children's first names", () => {
    const matches = {
      ...none,
      children: [
        { guardian_phone: "+972501234567", full_name: "יעל לוי" },
        { guardian_phone: "+972501234567", full_name: "נועם לוי" },
      ],
    };
    expect(contactLabel(PHONE, null, matches).name).toBe("הורה של יעל ונועם");
  });

  it("falls back to a lead, the WhatsApp name, then the number", () => {
    expect(contactLabel(PHONE, null, { ...none, leads: [{ phone: PHONE, name: "משה" }] }).kind).toBe("lead");
    expect(contactLabel(PHONE, "Moshe", none)).toEqual({ name: "Moshe", kind: "unknown", localPhone: "0501234567" });
    expect(contactLabel(PHONE, null, none).name).toBe("0501234567");
  });
});

describe("staff reply template", () => {
  it("greets by first name, or with שלום רב", () => {
    expect(staffReplyText(staffReplyGreeting("דנה כהן"))).toMatch(/^שלום דנה, כאן הצוות/);
    expect(staffReplyText(staffReplyGreeting(null))).toMatch(/^שלום רב, כאן הצוות/);
  });
});
