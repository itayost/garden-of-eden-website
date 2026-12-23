"use server";

import { verifyAdminOrTrainer } from "@/lib/actions/shared";
import { getCommunicationNotes } from "@/lib/actions/trainee-communication-log";
import { createAdminClient } from "@/lib/supabase/admin";
import { communicationEntries, type CommunicationEntry } from "../communication";
import { loadTraineeCalls } from "../load-calls";

export interface CommunicationHistory {
  entries: CommunicationEntry[];
  /** The retention calls could not be read, so the list may miss some. */
  callsFailed: boolean;
}

/** What staff wrote about talking with the family, and the retention calls, newest first. */
export async function getCommunicationHistoryAction(
  traineeId: string,
): Promise<{ success: true; data: CommunicationHistory } | { error: string }> {
  const { error: authError } = await verifyAdminOrTrainer();
  if (authError) return { error: authError };

  // Checks the id and the trainee's branch, so nothing below runs without it.
  const notes = await getCommunicationNotes(traineeId);
  if (notes.error) return { error: notes.error };

  const { data: trainee, error } = await createAdminClient()
    .from("profiles")
    .select("full_name, phone, guardian_phone")
    .eq("id", traineeId)
    .maybeSingle();
  if (error) console.error("getCommunicationHistoryAction profile error:", error);
  const calls = trainee ? await loadTraineeCalls(traineeId, [trainee.phone, trainee.guardian_phone]) : null;

  return {
    success: true,
    data: {
      entries: communicationEntries(notes.data, calls ?? [], trainee?.full_name ?? ""),
      callsFailed: calls === null,
    },
  };
}
