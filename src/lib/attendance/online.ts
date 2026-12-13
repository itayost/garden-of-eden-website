/**
 * The days many Trainees finished an online workout (isOnlineWorkout: a
 * slotless Training session with completed_at), through the service role.
 * An online workout is done alone, so finishing it is the only sign it was
 * trained; one that was built and not finished is not a training day.
 */
import "server-only";

import { readInChunks } from "@/lib/supabase/in-chunks";
import { groupBy, unique } from "@/lib/utils/collections";
import { must, type Db } from "./read";

/** The distinct, sorted days in `from..to` each Trainee finished an online workout, by Trainee. */
export async function loadOnlineWorkoutDays(
  db: Db,
  traineeIds: readonly string[],
  from: string,
  to: string,
): Promise<Map<string, string[]>> {
  const rows = must(
    "training_sessions",
    await readInChunks(unique(traineeIds), "trainee_id", () =>
      db
        .from("training_sessions")
        .select("trainee_id, session_date")
        .is("slot_id", null)
        .not("completed_at", "is", null)
        .gte("session_date", from)
        .lte("session_date", to)
        .order("id"),
    ),
  );
  return new Map(
    [...groupBy(rows, (row) => row.trainee_id)].map(([traineeId, items]) => [
      traineeId,
      unique(items.map((item) => item.session_date)).sort(),
    ]),
  );
}
