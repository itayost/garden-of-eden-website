import { describe, expect, it } from "vitest";
import { contactLabel, isKnownCustomer, matchedBranches, type PhoneMatches } from "../contacts";
import { staffReplyGreeting, staffReplyText } from "../staff-reply";

const none: PhoneMatches = { trainees: [], children: [], leads: [], branchesByProfile: new Map() };
const PHONE = "972501234567";

describe("isKnownCustomer", () => {
  it("is a trainee's or a parent's number, never a lead's", () => {
    expect(isKnownCustomer(PHONE, { ...none, trainees: [{ id: "t1", phone: "+972501234567", full_name: null }] })).toBe(true);
    expect(isKnownCustomer(PHONE, { ...none, children: [{ id: "c1", guardian_phone: "+972501234567", full_name: null }] })).toBe(
      true,
    );
    expect(isKnownCustomer(PHONE, { ...none, leads: [{ phone: PHONE, name: "ליד" }] })).toBe(false);
  });
});

describe("contactLabel", () => {
  it("names a trainee by the login phone first", () => {
    const matches = {
      ...none,
      trainees: [{ id: "t1", phone: "+972501234567", full_name: "דני כהן" }],
      leads: [{ phone: PHONE, name: "ליד" }],
      branchesByProfile: new Map([["t1", ["b1"]]]),
    };
    expect(contactLabel(PHONE, "Dani", matches)).toEqual({
      name: "דני כהן",
      kind: "trainee",
      localPhone: "0501234567",
    });
    expect(matchedBranches(PHONE, matches)).toEqual(["b1"]);
  });

  it("names a parent by the children's first names, with all their branches", () => {
    const matches = {
      ...none,
      children: [
        { id: "c1", guardian_phone: "+972501234567", full_name: "יעל לוי" },
        { id: "c2", guardian_phone: "+972501234567", full_name: "נועם לוי" },
      ],
      branchesByProfile: new Map([
        ["c1", ["b1"]],
        ["c2", ["b1", "b2"]],
      ]),
    };
    const label = contactLabel(PHONE, null, matches);
    expect(label.name).toBe("הורה של יעל ונועם");
    expect(matchedBranches(PHONE, matches)).toEqual(["b1", "b2"]);
  });

  it("falls back to a lead, the WhatsApp name, then the number", () => {
    expect(contactLabel(PHONE, null, { ...none, leads: [{ phone: PHONE, name: "משה" }] }).kind).toBe("lead");
    expect(contactLabel(PHONE, "Moshe", none)).toEqual({ name: "Moshe", kind: "unknown", localPhone: "0501234567" });
    expect(contactLabel(PHONE, null, none).name).toBe("0501234567");
    expect(matchedBranches(PHONE, none)).toEqual([]);
  });
});

describe("staff reply template", () => {
  it("greets by first name, or with שלום רב", () => {
    expect(staffReplyText(staffReplyGreeting("דנה כהן"))).toMatch(/^שלום דנה, כאן הצוות/);
    expect(staffReplyText(staffReplyGreeting(null))).toMatch(/^שלום רב, כאן הצוות/);
  });
});
