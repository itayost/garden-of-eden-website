import { describe, expect, it } from "vitest";
import { communicationEntries, entryTime, type RetentionCall } from "../communication";

const note = (id: string, created_at: string) => ({ id, author_id: "t1", author_name: "עדן", content: "דיברתי עם אמא", created_at });
const call = (id: string, createdAt: string, traineeName = "עומר לוי"): RetentionCall => ({
  id,
  outcome: "callback",
  notes: null,
  authorName: "דנה",
  createdAt,
  traineeName,
});

describe("communicationEntries", () => {
  it("puts notes and retention calls in one list, newest first", () => {
    const entries = communicationEntries(
      [note("n2", "2026-12-21T14:40:00+00:00"), note("n1", "2026-12-16T07:10:00+00:00")],
      [call("c1", "2026-12-18T09:05:00+00:00")],
      "עומר לוי",
    );
    expect(entries.map((e) => `${e.kind}:${e.id}`)).toEqual(["note:n2", "call:c1", "note:n1"]);
  });

  it("orders by the moment, whatever the offset it is written in", () => {
    const entries = communicationEntries(
      [note("early", "2026-12-21T10:30:00+02:00")],
      [call("late", "2026-12-21T09:00:00+00:00")],
      "עומר לוי",
    );
    expect(entries.map((e) => e.id)).toEqual(["late", "early"]);
  });

  it("names whom a call was about only when it was another child of the parent", () => {
    const about = (name: string) => {
      const [entry] = communicationEntries([], [call("c", "2026-12-18T09:05:00Z", name)], "עומר לוי");
      return entry.kind === "call" ? entry.about : undefined;
    };
    expect(about(" עומר  לוי ")).toBeNull();
    expect(about("נועה לוי")).toBe("נועה לוי");
  });
});

describe("entryTime", () => {
  it("is the Israel day and hour, with the year when it is another one", () => {
    expect(entryTime("2026-12-21T14:40:00Z", "2026-12-22")).toBe("21.12 בשעה 16:40");
    expect(entryTime("2025-06-30T22:15:00Z", "2026-12-22")).toBe("1.7.2025 בשעה 01:15");
  });
});
