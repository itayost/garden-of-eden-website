import { describe, expect, it } from "vitest";
import { inboxNote } from "../inbox-note";

describe("inboxNote", () => {
  it("names the report and who got it", () => {
    expect(inboxNote({ kind: "report", to: "parent", firstName: "נועם" })).toBe("נשלח להורה: הדוח השבועי של נועם");
    expect(inboxNote({ kind: "report", to: "player", firstName: "נועם" })).toBe("נשלח לשחקן: הדוח השבועי של נועם");
  });

  it("names התגעגענו", () => {
    expect(inboxNote({ kind: "missed_you", to: "parent", firstName: "נועם" })).toBe('נשלח להורה: "התגעגענו" על נועם');
  });

  it("leaves the name out when there is none", () => {
    expect(inboxNote({ kind: "missed_you", to: "parent", firstName: "" })).toBe('נשלח להורה: "התגעגענו"');
    expect(inboxNote({ kind: "report", to: "player", firstName: " " })).toBe("נשלח לשחקן: הדוח השבועי");
  });
});
