import "server-only";

import { cache } from "react";
import { getTrainingHistoryAction } from "@/features/training-history/lib/actions/training-history";
import { loadBuiltSessions, type BuiltSession } from "@/features/training-history/lib/queries";
import { loadRecentEntrances } from "@/lib/attendance/recent-entrances";
import type { HistoryEntry } from "@/lib/schedule/training-history";
import { createAdminClient } from "@/lib/supabase/admin";
import { israelToday } from "@/lib/utils/tasks";
import { pastTrainings, upcomingTrainings, type ArboxState, type PastTraining } from "./trainings";

export interface PlayerTrainings {
  today: string;
  /** The nearest first. */
  upcoming: HistoryEntry[];
  /** Newest first. */
  past: PastTraining[];
  branchNames: Readonly<Record<string, string>>;
  arbox: ArboxState;
  /** Null when they could not be read. */
  sessions: BuiltSession[] | null;
  /** The calendar's Hebrew error, or null. */
  error: string | null;
}

/**
 * A trainee's trainings from every source, read once per request: the
 * overview's card and the trainings tab show the same ones. The page checks
 * the caller's scope before it renders either; the calendar's action checks
 * it again. `arboxUserId` is null when the trainee is not in Arbox.
 */
export const loadPlayerTrainings = cache(
  async (traineeId: string, arboxUserId: number | null, trainsOnline: boolean): Promise<PlayerTrainings> => {
    const today = israelToday();
    const [history, entrances, sessions] = await Promise.all([
      getTrainingHistoryAction(traineeId),
      arboxUserId === null ? [] : loadRecentEntrances(arboxUserId, today),
      loadBuiltSessions(createAdminClient(), traineeId),
    ]);
    const entries = history.success ? history.data.entries : [];
    return {
      today,
      upcoming: upcomingTrainings(entries),
      past: pastTrainings({ entries, entrances: entrances ?? [], sessions: sessions ?? [], trainsOnline, today }),
      branchNames: history.success ? history.data.branchNames : {},
      arbox: arboxUserId === null ? "none" : entrances === null ? "failed" : "read",
      sessions,
      error: history.success ? null : history.error,
    };
  },
);
