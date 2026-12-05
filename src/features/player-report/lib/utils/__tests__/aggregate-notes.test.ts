import { describe, it, expect } from "vitest";
import { categorizeNotes } from "../aggregate-notes";
import type { TraineeReportNotes } from "@/lib/utils/trainee-notes";

const mockNotes: readonly TraineeReportNotes[] = [
  {
    reportId: "r1",
    reportDate: "2026-01-15",
    trainerName: "Coach A",
    trainerId: "trainer-a-id",
    notes: [
      { type: "achievements", label: "הישגים", details: "Great speed improvement", achievementCategories: ["מהירות"] },
      { type: "limitations", label: "מגבלות", details: "Needs flexibility work" },
    ],
  },
  {
    reportId: "r2",
    reportDate: "2026-01-20",
    trainerName: "Coach B",
    trainerId: "trainer-b-id",
    notes: [
      { type: "praise", label: "פרגון", details: "Great team player" },
      { type: "mental_state", label: "מצב נפשי", details: "Seemed tired" },
    ],
  },
];

describe("categorizeNotes", () => {
  it("separates strengths and weaknesses, leaving other categories out", () => {
    const result = categorizeNotes(mockNotes);

    expect(result.strengths).toHaveLength(1);
    expect(result.strengths[0].text).toContain("Great speed improvement");

    expect(result.weaknesses).toHaveLength(2);
    expect(result.weaknesses[0].text).toContain("Needs flexibility work");
    expect(result.weaknesses[1].text).toContain("Seemed tired");
  });

  it("returns empty arrays for no notes", () => {
    const result = categorizeNotes([]);
    expect(result.strengths).toHaveLength(0);
    expect(result.weaknesses).toHaveLength(0);
  });

  it("skips notes without details", () => {
    const notesWithoutDetails: readonly TraineeReportNotes[] = [
      {
        reportId: "r3",
        reportDate: "2026-02-01",
        trainerName: "Coach C",
        trainerId: "trainer-c-id",
        notes: [
          { type: "achievements", label: "הישגים", details: null },
          { type: "injuries", label: "פציעות", details: "Ankle sprain" },
        ],
      },
    ];
    const result = categorizeNotes(notesWithoutDetails);
    expect(result.strengths).toHaveLength(0);
    expect(result.weaknesses).toHaveLength(1);
    expect(result.weaknesses[0].text).toBe("Ankle sprain");
  });
});
