import { describe, expect, it } from "vitest";
import type { PlayerAssessment } from "@/types/assessment";
import { measuredSections } from "../measured-sections";
import { plotPoints, progressGroups } from "../progress-series";
import { draftOf, wouldLose } from "../report-draft";

const assessment = (values: Partial<PlayerAssessment>) => values as PlayerAssessment;
const note = (id: string, text: string) => ({ id, text }) as never;

describe("report draft", () => {
  const data = { latestSummary: null, weeklySummary: "מהדוחות", strengths: [note("1", "מהיר")], weaknesses: [], socialSkills: [] };

  it("starts from the weekly reports until a summary is saved", () => {
    expect(draftOf(data).summary).toBe("מהדוחות");
    expect(draftOf({ ...data, latestSummary: { summary: "שמור" } as never }).summary).toBe("שמור");
  });
  it("loses nothing when nothing changed, whatever the ids", () => {
    const loaded = draftOf(data);
    expect(wouldLose({ ...loaded, strengths: [{ id: "9", text: "מהיר" }] }, loaded)).toBe(false);
  });
  it("loses an edited summary, a changed line and an added one", () => {
    const loaded = draftOf(data);
    expect(wouldLose({ ...loaded, summary: "אחר" }, loaded)).toBe(true);
    expect(wouldLose({ ...loaded, strengths: [{ id: "1", text: "חזק" }] }, loaded)).toBe(true);
    expect(wouldLose({ ...loaded, socialSkills: [{ id: "2", text: "עוזר" }] }, loaded)).toBe(true);
  });
});

describe("measuredSections", () => {
  it("keeps a test done in either assessment and counts the rest", () => {
    const { sections, hidden } = measuredSections(assessment({ sprint_5m: 1.1 }), assessment({ jump_2leg_height: 30 }));
    expect(sections.map((s) => [s.title, s.rows.map((r) => r.field)])).toEqual([
      ["ספרינט", ["sprint_5m"]],
      ["ניתור", ["jump_2leg_height"]],
    ]);
    expect(hidden).toBe(20);
  });
});

describe("progress", () => {
  const days = [
    assessment({ assessment_date: "2026-12-03", sprint_5m: 1.12, sprint_10m: 2 }),
    assessment({ assessment_date: "2026-09-09", sprint_5m: 1.15 }),
    assessment({ assessment_date: "2026-06-12", sprint_5m: 1.19 }),
  ];
  it("offers only what was measured twice, oldest first", () => {
    const groups = progressGroups(days, [{ date: "2026-12-03T00:00:00Z", overall_rating: 70 }]);
    expect(groups.map((g) => g.title)).toEqual(["ספרינט"]);
    expect(groups[0].series.map((s) => s.key)).toEqual(["sprint_5m"]);
    expect(groups[0].series[0].points.map((p) => p.value)).toEqual([1.19, 1.15, 1.12]);
  });
  it("draws better higher, for a time as for a distance", () => {
    const points = [{ day: "a", value: 1 }, { day: "b", value: 2 }];
    expect(plotPoints({ points, lowerIsBetter: true }).map((p) => p.y)).toEqual([0, 1]);
    expect(plotPoints({ points, lowerIsBetter: false }).map((p) => p.y)).toEqual([1, 0]);
  });
  it("draws a value that never moved in the middle", () => {
    const points = [{ day: "a", value: 3 }, { day: "b", value: 3 }];
    expect(plotPoints({ points, lowerIsBetter: true }).map((p) => p.y)).toEqual([0.5, 0.5]);
  });
});
