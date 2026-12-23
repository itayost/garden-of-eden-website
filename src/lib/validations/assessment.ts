import { z } from "zod";

// Max lengths for text inputs
const MAX_SHORT_TEXT = 200;
const MAX_NOTES_TEXT = 1000;

// All fields are optional since partial assessments are allowed
export const assessmentSchema = z.object({
  // Assessment date
  assessment_date: z.string().max(MAX_SHORT_TEXT).optional(),

  // Sprint tests (seconds) - positive numbers with reasonable max
  sprint_5m: z.number().positive().max(30).optional().nullable(),
  sprint_10m: z.number().positive().max(30).optional().nullable(),
  sprint_20m: z.number().positive().max(60).optional().nullable(),

  // Jump tests (cm) - positive numbers with reasonable max
  jump_2leg_distance: z.number().positive().max(500).optional().nullable(),
  jump_right_leg: z.number().positive().max(400).optional().nullable(),
  jump_left_leg: z.number().positive().max(400).optional().nullable(),
  jump_2leg_height: z.number().positive().max(200).optional().nullable(),

  // Blaze Spot (count - correct hits in 1 minute, higher is better)
  blaze_spot_time: z.number().nonnegative().max(200).optional().nullable(),

  // Flexibility (cm) - positive numbers with reasonable max
  flexibility_ankle: z.number().nonnegative().max(100).optional().nullable(),
  flexibility_knee: z.number().nonnegative().max(100).optional().nullable(),
  flexibility_hip: z.number().nonnegative().max(100).optional().nullable(),

  // Categorical
  coordination: z.enum(["basic", "advanced", "deficient"]).optional().nullable(),
  leg_power_technique: z.enum(["normal", "deficient"]).optional().nullable(),
  body_structure: z.enum(["thin_weak", "good_build", "strong_athletic"]).optional().nullable(),

  kick_power_kaiser: z.number().min(0).max(999).optional().nullable(),
  kick_power_right_foot: z.number().min(0).max(999).optional().nullable(),
  kick_power_left_foot: z.number().min(0).max(999).optional().nullable(),
  kick_power_machine_pct: z.number().min(0).max(100).optional().nullable(),

  // Dribbling tests (seconds, lower is better); the DB CHECK allows 0 < x <= 30
  shuffle_10m: z.number().positive().max(30).optional().nullable(),
  sprint_10m_h: z.number().positive().max(30).optional().nullable(),
  sprint_10m_h_ball: z.number().positive().max(30).optional().nullable(),
  // Envelope tests take longer; the DB CHECK allows 0 < x <= 60
  envelope: z.number().positive().max(60).optional().nullable(),
  envelope_ball: z.number().positive().max(60).optional().nullable(),

  // Mental notes (free text) with max length
  concentration_notes: z.string().max(MAX_NOTES_TEXT).optional().nullable(),
  decision_making_notes: z.string().max(MAX_NOTES_TEXT).optional().nullable(),
  work_ethic_notes: z.string().max(MAX_NOTES_TEXT).optional().nullable(),
  recovery_notes: z.string().max(MAX_NOTES_TEXT).optional().nullable(),
  nutrition_notes: z.string().max(MAX_NOTES_TEXT).optional().nullable(),

  // General notes with max length
  notes: z.string().max(MAX_NOTES_TEXT).optional().nullable(),
});

export type AssessmentFormData = z.infer<typeof assessmentSchema>;

// All assessment form field names (for dynamic iteration)
export const ASSESSMENT_FIELDS: (keyof AssessmentFormData)[] = [
  "assessment_date",
  "sprint_5m",
  "sprint_10m",
  "sprint_20m",
  "jump_2leg_distance",
  "jump_right_leg",
  "jump_left_leg",
  "jump_2leg_height",
  "blaze_spot_time",
  "flexibility_ankle",
  "flexibility_knee",
  "flexibility_hip",
  "coordination",
  "leg_power_technique",
  "body_structure",
  "kick_power_kaiser",
  "kick_power_right_foot",
  "kick_power_left_foot",
  "kick_power_machine_pct",
  "shuffle_10m",
  "sprint_10m_h",
  "sprint_10m_h_ball",
  "envelope",
  "envelope_ball",
  "concentration_notes",
  "decision_making_notes",
  "work_ethic_notes",
  "recovery_notes",
  "nutrition_notes",
  "notes",
];
