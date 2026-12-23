import { describe, expect, it } from "vitest";
import { traineeOrigin, type OriginLead } from "../origin";

const lead: OriginLead = {
  id: "lead",
  name: "דנה כהן",
  createdAt: "2026-06-10T22:30:00Z",
  tabName: "שוערים",
  ageGroup: null,
  team: null,
  frequency: null,
  assignedTo: null,
  contactReps: [],
};
const account = "2026-06-12T08:00:00Z";

describe("traineeOrigin", () => {
  it("names the tab and the Israel day the lead came", () => {
    expect(traineeOrigin(lead, account)).toMatchObject({ from: "שוערים", day: "11/06/2026", registeredBefore: false });
  });

  it("says when the account came first", () => {
    expect(traineeOrigin(lead, "2025-01-01T08:00:00Z").registeredBefore).toBe(true);
  });

  it("puts the questionnaire answers in words and leaves out what was not answered", () => {
    const answered = { ...lead, ageGroup: "age_13_16", team: "team_maccabi_haifa", frequency: "freq_twice" };
    expect(traineeOrigin(answered, account).answers).toEqual(["גיל 13-16", "קבוצה: מכבי חיפה", "פעמיים בשבוע"]);
    expect(traineeOrigin({ ...lead, team: "עירוני" }, account).answers).toEqual(["קבוצה: עירוני"]);
    expect(traineeOrigin(lead, account).answers).toEqual([]);
  });

  it("names each person who handled the lead once, the assigned one first", () => {
    const handled = { ...lead, assignedTo: "מאמן א", contactReps: ["נציג ב", null, " מאמן א ", ""] };
    expect(traineeOrigin(handled, account).handledBy).toEqual(["מאמן א", "נציג ב"]);
  });
});
