import "server-only";

import { unstable_cache } from "next/cache";
import { loadArboxEntrancesInSpans } from "@/lib/attendance/arbox";
import { loadFreezeSpans } from "@/lib/attendance/freezes";
import { mustRead, type Db } from "@/lib/supabase/must-read";
import { loadRosterAttendanceBetween } from "@/lib/attendance/roster";
import { BOOKED_AHEAD_DAYS, frozenOn, RECENT_WINDOW_DAYS, recentAttendance } from "@/lib/attendance/recent";
import { createAdminClient } from "@/lib/supabase/admin";
import { readAllPages, readInChunks } from "@/lib/supabase/in-chunks";
import { groupBy, unique } from "@/lib/utils/collections";
import { addDays } from "@/lib/utils/iso-date";
import { israelMinutesOfDay } from "@/lib/utils/israel-time";
import { israelToday } from "@/lib/utils/tasks";
import { normalizePhoneIL } from "@/lib/validations/common";
import { absentPlayers, inBranches, isAway, type AbsentPlayer, type LoggedCall, type TraineeRecent } from "./rules";

/**
 * Reads behind the absence alert and the retention "אימון אחרון" column,
 * through the service role. Callers gate with verifyAdminOrTrainer() and
 * narrow the result to the caller's branches.
 */

const must = mustRead("absence");

/** Cache tag of the last-training index. */
export const ABSENCE_INDEX_TAG = "absence-recent-index";

export interface RecentIndex {
  /** Live Trainees who trained in the window, each once. */
  readonly trainees: readonly TraineeRecent[];
  /** The Arbox read failed: Arbox members' last training is the calendar's only. */
  readonly arboxFailed: boolean;
}

interface ProfileRead {
  id: string;
  full_name: string | null;
  phone: string | null;
  guardian_phone: string | null;
  arbox_user_id: number | null;
  is_active: boolean;
}

/** Thrown inside the cache so an index without Arbox is never kept; it carries that index. */
class ArboxUnavailable extends Error {
  constructor(readonly index: RecentIndex) {
    super("Arbox entrances could not be read");
  }
}

async function buildIndex(db: Db, today: string, now: Date): Promise<RecentIndex> {
  const from = addDays(today, -(RECENT_WINDOW_DAYS - 1));
  // The Roster does not wait for the profiles; only the Arbox read needs them.
  const rosterRead = loadRosterAttendanceBetween(db, from, addDays(today, BOOKED_AHEAD_DAYS - 1));
  const profiles = must(
    "profiles",
    await readAllPages<ProfileRead>(() =>
      db
        .from("profiles")
        .select("id, full_name, phone, guardian_phone, arbox_user_id, is_active")
        .eq("role", "trainee")
        .is("deleted_at", null)
        .order("id"),
    ),
  );
  const [roster, arbox] = await Promise.all([
    rosterRead,
    loadArboxEntrancesInSpans(
      profiles.map((p) => ({ id: p.id, arboxUserId: p.arbox_user_id })),
      from,
      today,
    ),
  ]);

  const israelNow = { date: today, minutes: israelMinutesOfDay(now) };
  const trained = profiles.flatMap((p) => {
    const recent = recentAttendance(roster.get(p.id) ?? [], arbox.byProfile.get(p.id) ?? [], israelNow);
    return recent.lastTrainedOn === null ? [] : [{ profile: p, lastTrainedOn: recent.lastTrainedOn, bookedAhead: recent.bookedAhead }];
  });
  const ids = trained.map((t) => t.profile.id);
  const [freezes, memberships] = await Promise.all([
    loadFreezeSpans(db, ids, today),
    readInChunks<{ profile_id: string; branch_id: string }>(ids, "profile_id", () =>
      db.from("profile_branches").select("profile_id, branch_id").order("profile_id"),
    ).then((result) => must("profile_branches", result)),
  ]);
  const branchesOf = groupBy(memberships, (m) => m.profile_id);

  return {
    trainees: trained.map(({ profile, lastTrainedOn, bookedAhead }) => ({
      profileId: profile.id,
      name: profile.full_name?.trim() || "בלי שם",
      phone: normalizePhoneIL(profile.phone),
      guardianPhone: normalizePhoneIL(profile.guardian_phone),
      branchIds: (branchesOf.get(profile.id) ?? []).map((m) => m.branch_id).sort(),
      lastTrainedOn,
      bookedAhead,
      frozen: frozenOn(freezes.get(profile.id) ?? [], today),
      arboxLinked: profile.arbox_user_id !== null,
      active: profile.is_active,
    })),
    arboxFailed: arbox.failed,
  };
}

/**
 * The index is the costly read here (every Roster row of two months, Arbox's
 * entrances of two months, every trainee profile), so it is kept for fifteen
 * minutes per Israel day: a training today shows by the next quarter hour.
 * Only a full read is kept: when Arbox fails, the next load tries again.
 * Calls are read fresh on every load, so a documented call clears the alert
 * at once.
 */
const cachedIndex = unstable_cache(
  // The day is the cache key: a new Israel day never reads yesterday's index.
  async (today: string): Promise<RecentIndex> => {
    const index = await buildIndex(createAdminClient(), today, new Date());
    if (index.arboxFailed) throw new ArboxUnavailable(index);
    return index;
  },
  [ABSENCE_INDEX_TAG],
  { revalidate: 900, tags: [ABSENCE_INDEX_TAG] },
);

/** The last-training index as of now; the calendar alone, marked arboxFailed, while Arbox cannot be read. */
export async function loadRecentIndex(): Promise<RecentIndex> {
  try {
    return await cachedIndex(israelToday());
  } catch (err) {
    if (err instanceof ArboxUnavailable) return err.index;
    throw err;
  }
}

/** Calls documented under these phones since a day. */
async function loadCallsSince(db: Db, phones: readonly string[], since: string): Promise<LoggedCall[]> {
  if (phones.length === 0) return [];
  return must(
    "retention_call_log",
    await readInChunks<LoggedCall>(phones, "trainee_phone", () =>
      db
        .from("retention_call_log")
        .select("trainee_phone, created_at")
        // A day early, so the first hours of an Israel day are never lost to UTC.
        .gte("created_at", `${addDays(since, -1)}T00:00:00Z`)
        .order("id"),
    ),
  );
}

/** The absent players of these branches (null: every branch), with the calls documented since they left. */
export async function loadAbsentPlayers(
  db: Db,
  index: RecentIndex,
  branchIds: readonly string[] | null,
): Promise<AbsentPlayer[]> {
  const today = israelToday();
  const away = index.trainees.filter((t) => inBranches(t, branchIds) && isAway(t, today, index.arboxFailed));
  if (away.length === 0) return [];
  const phones = unique(away.flatMap((t) => [t.phone, t.guardianPhone].filter((p): p is string => p !== null)));
  const earliest = away.reduce((min, t) => (t.lastTrainedOn < min ? t.lastTrainedOn : min), today);
  const calls = await loadCallsSince(db, phones, earliest);
  return absentPlayers(away, calls, today, index.arboxFailed);
}
