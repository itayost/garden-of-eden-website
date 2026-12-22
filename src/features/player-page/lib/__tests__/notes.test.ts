import { describe, expect, it } from "vitest";
import type { NoteCategoryType, TraineeNote, TraineeReportNotes } from "@/lib/utils/trainee-notes";
import { filterNotes, noteFilters, noteText, writtenNotes } from "../notes";

const note = (type: NoteCategoryType, details: string | null = null, topics?: string[]): TraineeNote => ({
  type,
  label: type,
  details,
  achievementCategories: topics,
});

const report = (reportId: string, ...notes: TraineeNote[]): TraineeReportNotes => ({
  reportId,
  reportDate: "2026-12-20",
  trainerName: "יואב",
  trainerId: "t1",
  notes,
});

describe("writtenNotes", () => {
  it("leaves out a report that only says the trainee was there", () => {
    expect(writtenNotes([report("a", note("worked_on", null, [])), report("b", note("worked_on", "  ", []))])).toEqual([]);
  });

  it("keeps work with a topic or a text", () => {
    const reports = [report("a", note("worked_on", null, ["כדרור"])), report("b", note("worked_on", "בעיטה ברגל שמאל", []))];
    expect(writtenNotes(reports)).toEqual(reports);
  });

  it("keeps a mark with no text, and drops only the empty work beside it", () => {
    const [kept] = writtenNotes([report("a", note("worked_on", null, []), note("praise"))]);
    expect(kept.notes.map((n) => n.type)).toEqual(["praise"]);
  });
});

describe("noteText", () => {
  it("puts the topics before the text", () => {
    expect(noteText(note("worked_on", "עם הגב לשער", ["כדרור", "קבלת כדור"]))).toBe("כדרור, קבלת כדור · עם הגב לשער");
    expect(noteText(note("worked_on", null, ["כדרור"]))).toBe("כדרור");
    expect(noteText(note("praise"))).toBe("");
  });
});

describe("noteFilters", () => {
  const reports = [
    report("a", note("worked_on", "סיומת"), note("praise")),
    report("b", note("injuries", "כאב בקרסול"), note("mental_state", "עייף")),
    report("c", note("video_feedback")),
  ];

  it("counts the reports each filter shows", () => {
    expect(noteFilters(reports).map((f) => `${f.label} ${f.count}`)).toEqual(["הכל 3", "לשים לב 1", "עבודה 1", "מחמאות 1"]);
  });

  it("offers no filter that shows nothing, and none at all when it changes nothing", () => {
    expect(noteFilters([reports[0], reports[2]]).map((f) => f.key)).toEqual(["all", "work", "praise"]);
    expect(noteFilters([report("a", note("worked_on", "סיומת"))])).toEqual([]);
    expect(noteFilters([])).toEqual([]);
  });

  it("shows only the notes of the kind", () => {
    expect(filterNotes(reports, "work").map((r) => r.notes.map((n) => n.type))).toEqual([["worked_on"]]);
    expect(filterNotes(reports, "attention")[0].notes).toHaveLength(2);
    expect(filterNotes(reports, "all")).toEqual(reports);
  });
});
