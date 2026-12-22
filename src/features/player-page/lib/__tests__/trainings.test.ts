import { describe, expect, it } from "vitest";
import { historySummary, type HistoryEntry, type HistoryStatus } from "@/lib/schedule/training-history";
import { trainingsLine, trainingsOverview } from "../trainings";

const entry = (schedule_date: string, status: HistoryStatus): HistoryEntry => ({
  id: schedule_date,
  trainee_name: "עומר לוי",
  schedule_date,
  start_time: "17:00",
  branch_id: null,
  location_he: null,
  trainer_names: [],
  cancelled_at: null,
  late_cancel: false,
  removed_at: null,
  called_off: false,
  status,
});

const entries = [
  entry("2026-12-31", "upcoming"),
  entry("2026-12-24", "upcoming"),
  entry("2026-12-22", "upcoming"),
  entry("2026-12-17", "attended"),
  entry("2026-12-15", "late_cancel"),
  entry("2026-12-10", "attended"),
];

describe("trainingsOverview", () => {
  it("sets the nearest booking apart and lists only what already happened", () => {
    const { next, moreBooked, past } = trainingsOverview(entries, [], 2);
    expect(next?.id).toBe("2026-12-22");
    expect(moreBooked).toBe(2);
    expect(past.map((p) => p.date)).toEqual(["2026-12-17", "2026-12-15"]);
  });
  it("has no next training when nothing is booked", () => {
    expect(trainingsOverview(entries.slice(3), [], 5)).toMatchObject({ next: null, moreBooked: 0 });
  });
  it("adds Arbox entrances by date, once for a day the calendar already has", () => {
    const entrances = [
      { date: "2026-12-10", className: "קבוצתי" },
      { date: "2026-12-15", className: null },
      { date: "2026-12-16", className: "קבוצתי" },
    ];
    // A late cancel is not a training, so an entrance that day still shows.
    expect(trainingsOverview(entries, entrances, 10).past.map((p) => `${p.date} ${p.kind}`)).toEqual([
      "2026-12-17 calendar",
      "2026-12-16 arbox",
      "2026-12-15 calendar",
      "2026-12-15 arbox",
      "2026-12-10 calendar",
    ]);
  });
});

describe("trainingsLine", () => {
  it("counts what happened in words and leaves out what is zero", () => {
    expect(trainingsLine(historySummary(entries))).toBe("2 אימונים · ביטול מאוחר אחד");
    expect(trainingsLine(historySummary([]))).toBe("");
  });
});
