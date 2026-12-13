import { describe, expect, it } from "vitest";
import type { PhoneMatches } from "../contacts";
import { contactNote, peopleBehind, pickPerson, trainsAt, type PersonBehind } from "../identify";

const PHONE = "972501234567";
const PLUS = "+972501234567";
const none: PhoneMatches = { trainees: [], children: [], leads: [], branchesByProfile: new Map() };
const BRANCHES = [
  { id: "b-haifa", name: "חיפה" },
  { id: "b-ka", name: "קריית אתא" },
];

describe("peopleBehind", () => {
  it("is nobody for a lead's number", () => {
    expect(peopleBehind(PHONE, { ...none, leads: [{ phone: PHONE, name: "ליד" }] })).toEqual([]);
  });

  it("lists the trainee first, then the children, by first name with their branches", () => {
    const matches: PhoneMatches = {
      ...none,
      trainees: [{ id: "t1", phone: PLUS, full_name: "דני כהן" }],
      children: [
        { id: "c1", guardian_phone: PLUS, full_name: "יעל לוי" },
        { id: "c2", guardian_phone: "+972509999999", full_name: "אחר" },
      ],
      branchesByProfile: new Map([
        ["t1", ["b-ka"]],
        ["c1", ["b-haifa"]],
      ]),
    };
    expect(peopleBehind(PHONE, matches)).toEqual([
      { profileId: "t1", firstName: "דני", relation: "self", branchIds: ["b-ka"] },
      { profileId: "c1", firstName: "יעל", relation: "child", branchIds: ["b-haifa"] },
    ]);
  });

  it("lists a profile once, as the trainee, when its own phone is also its parent phone", () => {
    const matches: PhoneMatches = {
      ...none,
      trainees: [{ id: "t1", phone: PLUS, full_name: null }],
      children: [{ id: "t1", guardian_phone: PLUS, full_name: null }],
    };
    expect(peopleBehind(PHONE, matches)).toEqual([{ profileId: "t1", firstName: "ללא שם", relation: "self", branchIds: [] }]);
  });
});

const noa: PersonBehind = { profileId: "c1", firstName: "נועה", relation: "child", branchIds: ["b-ka"] };
const omer: PersonBehind = { profileId: "c2", firstName: "עומר", relation: "child", branchIds: ["b-haifa"] };

describe("pickPerson", () => {
  it("refuses an unknown number", () => {
    expect(pickPerson([], "נועה")).toHaveProperty("refusal");
  });

  it("takes the only player on the number without a name", () => {
    expect(pickPerson([noa], null)).toEqual({ person: noa });
  });

  it("asks which player when several are on the number and no name is given", () => {
    const pick = pickPerson([noa, omer], null);
    expect("refusal" in pick && pick.refusal).toContain("נועה, עומר");
  });

  it("finds a player by first name, even when given in full", () => {
    expect(pickPerson([noa, omer], "עומר לוי")).toEqual({ person: omer });
  });

  it("hands off when two players on the number share the name", () => {
    const pick = pickPerson([noa, { ...omer, firstName: "נועה" }], "נועה");
    expect("refusal" in pick && pick.refusal).toContain("hand_off");
  });

  it("refuses a name that is not on the number", () => {
    const pick = pickPerson([noa, omer], "דני");
    expect("refusal" in pick && pick.refusal).toContain("אין שחקן בשם הזה");
  });
});

describe("trainsAt", () => {
  it("is the person's branch membership", () => {
    expect(trainsAt(noa, "b-ka")).toBe(true);
    expect(trainsAt(noa, "b-haifa")).toBe(false);
    expect(trainsAt(noa, null)).toBe(false);
  });
});

describe("contactNote", () => {
  it("tells the model an unknown number has no plan access", () => {
    expect(contactNote([], BRANCHES)).toContain("no player or parent is registered");
  });

  it("names first names and branches only", () => {
    const note = contactNote([noa, { ...omer, branchIds: [] }], BRANCHES);
    expect(note).toContain("נועה (branch: קריית אתא)");
    expect(note).toContain("עומר (branch: אין סניף)");
    expect(note).not.toContain("c1");
  });
});
