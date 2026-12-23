import { describe, expect, it } from "vitest";
import { botStatus, type BotSwitchRow } from "../bot/gate";
import { filterInbox, waitingText } from "../inbox-filter";
import { dayLabel } from "../message-text";

const now = new Date("2026-12-23T12:00:00Z");
const ago = (minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString();

it("waitingText counts minutes, then hours, then days", () => {
  expect([0, 1, 50, 60, 125, 5 * 60, 24 * 60, 2 * 24 * 60, 72 * 60].map((m) => waitingText(ago(m), now))).toEqual([
    "ממתינה עכשיו",
    "ממתינה דקה",
    "ממתינה 50 דקות",
    "ממתינה שעה",
    "ממתינה שעתיים",
    "ממתינה 5 שעות",
    "ממתינה יום",
    "ממתינה יומיים",
    "ממתינה 3 ימים",
  ]);
  // A message stamped a moment ahead of the page's clock.
  expect(waitingText(ago(-2), now)).toBe("ממתינה עכשיו");
});

it("filterInbox keeps one state, or everything", () => {
  const rows = [{ state: "waiting" as const }, { state: "bot" as const }];
  expect(filterInbox(rows, "waiting")).toEqual([rows[0]]);
  expect(filterInbox(rows, "all")).toHaveLength(2);
});

it("dayLabel goes by the Israel day", () => {
  expect(dayLabel("2026-12-22T22:30:00Z", now)).toBe("היום");
  expect(dayLabel("2026-12-22T12:00:00Z", now)).toBe("אתמול");
  expect(dayLabel("2026-12-18T12:00:00Z", now)).toBe("18.12");
  expect(dayLabel("2025-12-18T12:00:00Z", now)).toBe("18.12.2025");
});

describe("botStatus", () => {
  const rows = (off: readonly (string | null)[]): BotSwitchRow[] =>
    [null, "חיפה", "אונליין"].map((name) => ({ branchId: name, label: name ?? "כל הבוט", enabled: !off.includes(name) }));
  const fine = { keyMissing: false, testOnly: false };

  it("is quiet when nothing stops the bot", () => {
    expect(botStatus(rows([]), fine)).toEqual({ line: "הבוט עונה בכל הסניפים", stops: [] });
  });
  it("names the branches it is off in", () => {
    const status = botStatus(rows(["אונליין"]), fine);
    expect(status.line).toBe("הבוט עונה בחלק מהסניפים");
    expect(status.stops.map((stop) => stop.title)).toEqual(["הבוט כבוי בסניף אונליין."]);
  });
  it("says only the widest reason", () => {
    expect(botStatus(rows([null, "חיפה"]), fine)).toMatchObject({ line: "הבוט כבוי", stops: [{ tone: "attention" }] });
    expect(botStatus(rows([null]), { keyMissing: true, testOnly: true })).toMatchObject({ line: "הבוט לא עונה", stops: [{ tone: "danger" }] });
  });
  it("adds the test list", () => {
    expect(botStatus(rows([]), { ...fine, testOnly: true }).line).toBe("הבוט במצב בדיקה");
  });
});
