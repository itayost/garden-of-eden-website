import { describe, expect, it } from "vitest";
import { contactLabel, matchedBranches, type PhoneMatches } from "../contacts";
import { staffReplyGreeting, staffReplyText } from "../staff-reply";

const none: PhoneMatches = { trainees: [], children: [], leads: [], branchesByProfile: new Map() };
const PHONE = "972501234567";

describe("contactLabel", () => {
  it("names a trainee by the login phone first", () => {
    const matches = {
      ...none,
      trainees: [{ id: "t1", phone: "+972501234567", full_name: "דני כהן" }],
      leads: [{ id: "l1", phone: PHONE, name: "ליד", tabSlug: "paid" }],
      branchesByProfile: new Map([["t1", ["b1"]]]),
    };
    expect(contactLabel(PHONE, "Dani", matches)).toEqual({
      name: "דני כהן",
      kind: "trainee",
      localPhone: "0501234567",
      pages: [{ label: "לדף של דני", href: "/admin/users/t1" }],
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
    expect(label.pages.map((page) => page.href)).toEqual(["/admin/users/c1", "/admin/users/c2"]);
    expect(matchedBranches(PHONE, matches)).toEqual(["b1", "b2"]);
  });

  it("falls back to a lead, the WhatsApp name, then the number", () => {
    const lead = contactLabel(PHONE, null, { ...none, leads: [{ id: "l1", phone: PHONE, name: "משה", tabSlug: "paid" }] });
    expect(lead.kind).toBe("lead");
    expect(lead.pages).toEqual([{ label: "לדף הליד", href: "/admin/leads?tab=paid&lead=l1" }]);
    expect(contactLabel(PHONE, "Moshe", none)).toEqual({ name: "Moshe", kind: "unknown", localPhone: "0501234567", pages: [] });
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
