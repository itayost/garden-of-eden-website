import "server-only";

import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { trackForUser } from "@/features/branches/lib/track";
import { trainsOnline } from "@/lib/branches/track";
import { createAdminClient } from "@/lib/supabase/admin";
import { typedFrom } from "@/lib/supabase/helpers";
import { intakeStatus, type IntakeStatus } from "./status";
import type { IntakeAnswers } from "./types";

/** An online_intakes row, with the answers read as IntakeAnswers (the generated type says Json). */
export interface IntakeRow {
  id: string;
  trainee_id: string;
  version: string;
  answers: IntakeAnswers;
  doctor_reasons: string[];
  player_signature: string;
  parent_signature: string | null;
  submitted_at: string;
  doctor_cleared_at: string | null;
  doctor_cleared_by: string | null;
  doctor_clearance_note: string | null;
  read_at: string | null;
  read_by: string | null;
  updated_at: string;
}

const INTAKE_COLUMNS =
  "id, trainee_id, version, answers, doctor_reasons, player_signature, parent_signature, submitted_at, doctor_cleared_at, doctor_cleared_by, doctor_clearance_note, read_at, read_by, updated_at";

/** One trainee's intake through the service role, null when none was sent. Throws on a failed read. */
export async function readIntake(db: SupabaseClient, traineeId: string): Promise<IntakeRow | null> {
  const { data, error } = (await typedFrom(db, "online_intakes")
    .select(INTAKE_COLUMNS)
    .eq("trainee_id", traineeId)
    .maybeSingle()) as { data: IntakeRow | null; error: { message: string } | null };
  if (error) throw new Error(`online_intakes: ${error.message}`);
  return data;
}

/** The few intake columns the workout screens read: the clearance, the team's week, and what and how often they can train. */
export interface IntakeBrief {
  readonly doctor_reasons: string[];
  readonly doctor_cleared_at: string | null;
  readonly team_week: unknown;
  readonly equipment: unknown;
  readonly sessions_per_week: unknown;
  readonly session_length: unknown;
}

/**
 * One trainee's IntakeBrief through the service role, once per request (the
 * workout page asks for the hold and the team week; both share this read).
 * Null when none was sent; `failed` when the read failed (logged).
 */
export const readIntakeBrief = cache(async (userId: string): Promise<IntakeBrief | null | "failed"> => {
  const { data, error } = (await typedFrom(createAdminClient(), "online_intakes")
    .select(
      "doctor_reasons, doctor_cleared_at, team_week:answers->team_week, equipment:answers->equipment, sessions_per_week:answers->sessions_per_week, session_length:answers->session_length",
    )
    .eq("trainee_id", userId)
    .maybeSingle()) as { data: IntakeBrief | null; error: { message: string } | null };
  if (error) {
    console.error("readIntakeBrief failed:", error.message);
    return "failed";
  }
  return data;
});

/**
 * Where an online or hybrid trainee's intake stands, for their dashboard and
 * the form page; null for anyone else, or when the read fails (the card then
 * hides: a broken read must not nag a trainee who already sent it).
 */
export async function ownIntakeStatus(userId: string, role: string | null | undefined): Promise<IntakeStatus | null> {
  if (role !== "trainee") return null;
  // The intake read starts beside the track read (cached per request), so an
  // online trainee's dashboard waits one round trip, not two.
  const [track, intake] = await Promise.all([trackForUser(userId), readIntakeBrief(userId)]);
  if (!trainsOnline(track) || intake === "failed") return null;
  return intakeStatus(intake);
}

/**
 * Whether the trainee's workouts wait for a doctor's clearance (owner,
 * 2026-12-10: the intake named a reason and no staff member has marked it).
 * A failed read holds nothing here: a broken read must never stop a trainee
 * who sent no intake from training (the exercise_logs policies still hold a
 * waiting trainee through trainee_may_log()).
 */
export async function waitingForDoctor(traineeId: string): Promise<boolean> {
  const intake = await readIntakeBrief(traineeId);
  return intake !== "failed" && intakeStatus(intake) === "waiting_doctor";
}
