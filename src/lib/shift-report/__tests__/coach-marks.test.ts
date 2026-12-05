import { describe, expect, it } from "vitest";
import { coachMarks } from "../coach-marks";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";

describe("coachMarks", () => {
  const reports = [
    {
      trainer_id: "coach-1",
      report_date: "2026-12-03",
      training_star_ids: [A],
      praise_trainee_ids: [A, B],
      praise_per_trainee: {},
      achievements_trainee_ids: [],
      achievements_per_trainee: { [B]: { details: "" } },
    },
    {
      trainer_id: "coach-2",
      report_date: "2026-12-01",
      training_star_ids: [A, B],
      praise_trainee_ids: [],
      praise_per_trainee: null,
      achievements_trainee_ids: null,
      achievements_per_trainee: null,
    },
  ];

  it("gives one trainee's stars, praise and notable improvements, oldest first", () => {
    expect(coachMarks(reports, A)).toEqual([
      { kind: "star", date: "2026-12-01", trainerId: "coach-2" },
      { kind: "star", date: "2026-12-03", trainerId: "coach-1" },
      { kind: "praise", date: "2026-12-03", trainerId: "coach-1" },
    ]);
  });

  it("reads a mark from the per-trainee entries too", () => {
    expect(coachMarks(reports, B)).toEqual([
      { kind: "star", date: "2026-12-01", trainerId: "coach-2" },
      { kind: "praise", date: "2026-12-03", trainerId: "coach-1" },
      { kind: "improved", date: "2026-12-03", trainerId: "coach-1" },
    ]);
  });

  it("is empty for a trainee no report names", () => {
    expect(coachMarks(reports, "nobody")).toEqual([]);
  });
});
