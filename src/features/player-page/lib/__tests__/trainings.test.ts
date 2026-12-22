import { describe, expect, it } from "vitest";
import { historySummary, type HistoryEntry, type HistoryStatus } from "@/lib/schedule/training-history";
import { recentTrainings, trainingsLine } from "../trainings";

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

describe("recentTrainings", () => {
  it("keeps the two nearest bookings and fills with what already happened", () => {
    expect(recentTrainings(entries, 4).map((e) => e.id)).toEqual(["2026-12-24", "2026-12-22", "2026-12-17", "2026-12-15"]);
  });
  it("shows only the past when nothing is booked", () => {
    expect(recentTrainings(entries.slice(3), 5)).toHaveLength(3);
  });
});

describe("trainingsLine", () => {
  it("counts in words and leaves out what is zero", () => {
    expect(trainingsLine(historySummary(entries))).toBe("2 אימונים · ביטול מאוחר אחד · 3 עתידיים");
    expect(trainingsLine(historySummary([]))).toBe("");
  });
});
