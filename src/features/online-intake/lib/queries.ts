import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { trackForUser } from "@/features/branches/lib/track";
import { trainsOnline } from "@/lib/branches/track";
import { createAdminClient } from "@/lib/supabase/admin";
import { typedFrom } from "@/lib/supabase/helpers";
import { intakeStatus, type IntakeStatus } from "./status";
import type { IntakeAnswers } from "./types";

/** An online_intakes row. typedFrom until db:types runs after the migration. */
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

/**
 * Where an online or hybrid trainee's intake stands, for their dashboard and
 * the form page; null for anyone else, or when the read fails (the card then
 * hides: a broken read must not nag a trainee who already sent it).
 */
export async function ownIntakeStatus(userId: string, role: string | null | undefined): Promise<IntakeStatus | null> {
  if (role !== "trainee") return null;
  // The status read starts beside the track read (cached per request), so an
  // online trainee's dashboard waits one round trip, not two; it reads only
  // the two columns the status needs.
  const [track, intake] = await Promise.all([
    trackForUser(userId),
    typedFrom(createAdminClient(), "online_intakes")
      .select("doctor_reasons, doctor_cleared_at")
      .eq("trainee_id", userId)
      .maybeSingle() as unknown as Promise<{
      data: Pick<IntakeRow, "doctor_reasons" | "doctor_cleared_at"> | null;
      error: { message: string } | null;
    }>,
  ]);
  if (!trainsOnline(track)) return null;
  if (intake.error) {
    console.error("ownIntakeStatus failed:", intake.error.message);
    return null;
  }
  return intakeStatus(intake.data);
}
