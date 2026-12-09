import "server-only";

import type { createAdminClient } from "@/lib/supabase/admin";
import { typedFrom } from "@/lib/supabase/helpers";
import { readInChunks } from "@/lib/supabase/in-chunks";
import { ROSTER_SLOT_SELECT, type RosterSlot } from "@/lib/shift-report/roster";
import { israelDateStr, israelMinutesOfDay } from "@/lib/utils/israel-time";
import { firstNameOf } from "@/lib/utils/profile";
import { formatPhoneToInternational } from "@/lib/validations/common";
import { postWorkoutTemplateConfigured, sendPostWorkoutReminder } from "@/lib/whatsapp/plan-templates";
import { runUntil } from "@/features/weekly-reports/lib/jobs/run-until";
import { dueReminders, reminderCandidates, type DueReminder, type EndedShift, type FiledReport } from "./due";

/** At most this many reminders a run; the rest go on the next run, ten minutes later. */
const MAX_PER_RUN = 60;
/** Reminders sent at once. */
const CONCURRENCY = 4;
/** No reminder is started after this long, well inside the route's 120 seconds. */
const BUDGET_MS = 75_000;
const DAY_MS = 24 * 60 * 60 * 1000;

type Db = ReturnType<typeof createAdminClient>;

type Outcome = "sent" | "failed" | "no_phone" | "deferred" | "taken";
type Tally = Partial<Record<Outcome | "unrecorded", number>>;

export type ReminderRunResult = { skipped: "template_not_configured" | "read_failed" } | { due: number; outcomes: Tally };

/** Today's shifts that have ended by `now`, with the Israel minute each ended. */
async function endedShifts(db: Db, today: string, now: Date): Promise<EndedShift[] | null> {
  const { data, error } = await db
    .from("trainer_shifts")
    .select("trainer_id, start_time, end_time")
    .gte("start_time", new Date(now.getTime() - DAY_MS).toISOString())
    .not("end_time", "is", null)
    .lte("end_time", now.toISOString());
  if (error) {
    console.error("[post-workout-reminders] shifts read failed:", error);
    return null;
  }
  return (data ?? []).flatMap((s) =>
    s.end_time !== null && israelDateStr(s.start_time) === today && israelDateStr(s.end_time) === today
      ? [{ trainerId: s.trainer_id, endedMinutes: israelMinutesOfDay(new Date(s.end_time)) }]
      : [],
  );
}

/**
 * Who of `ids` is an active trainee (with the name) and who filled the form
 * today. Null when a read failed: nothing is sent on a guess.
 */
async function traineeChecks(db: Db, ids: string[], today: string, now: Date) {
  const since = new Date(now.getTime() - DAY_MS).toISOString();
  const [profiles, forms] = await Promise.all([
    readInChunks(ids, "id", () =>
      db.from("profiles").select("id, full_name").eq("role", "trainee").eq("is_active", true).is("deleted_at", null).order("id"),
    ),
    readInChunks(ids, "user_id", () =>
      db
        .from("post_workout_forms")
        .select("user_id, training_date, submitted_at")
        .or(`training_date.eq.${today},submitted_at.gte.${since}`)
        .order("id"),
    ),
  ]);
  const failed = profiles.error ?? forms.error;
  if (failed) {
    console.error("[post-workout-reminders] checks read failed:", failed);
    return null;
  }
  return {
    names: new Map(profiles.data.map((p) => [p.id, p.full_name])),
    filled: new Set(
      forms.data
        .filter((f) => f.training_date === today || (f.submitted_at !== null && israelDateStr(f.submitted_at) === today))
        .map((f) => f.user_id),
    ),
  };
}

// The table is not in the generated types until `npm run db:types` runs after its migration.
const remindersTable = (db: Db) => typedFrom(db, "post_workout_reminders");

/**
 * Claims today's reminder row for the trainee. False when another run (or an
 * earlier one) already holds it, or the claim failed: either way, no send.
 */
async function claim(db: Db, due: DueReminder, today: string): Promise<boolean> {
  const { data, error } = await remindersTable(db)
    .upsert(
      { trainee_id: due.traineeId, reminder_date: today, trainer_id: due.trainerId },
      { onConflict: "trainee_id,reminder_date", ignoreDuplicates: true },
    )
    .select("id");
  if (error) console.error("[post-workout-reminders] claim failed:", error);
  return !error && (data ?? []).length > 0;
}

/** Writes the outcome on the claimed row; false when the write failed (logged). */
async function record(db: Db, due: DueReminder, today: string, outcome: { message_id: string } | { skip_reason: string }) {
  const { error } = await remindersTable(db).update(outcome).eq("trainee_id", due.traineeId).eq("reminder_date", today);
  if (error) console.error("[post-workout-reminders] record failed:", error);
  return !error;
}

/**
 * The trainee's login phone: auth.users, not profiles.phone, which the
 * trainee can edit and must not redirect messages. Undefined when the read
 * failed, null when the account has none.
 */
async function loginPhone(db: Db, traineeId: string): Promise<string | null | undefined> {
  const { data, error } = await db.auth.admin.getUserById(traineeId);
  if (error) {
    console.error("[post-workout-reminders] auth read failed:", error);
    return undefined;
  }
  return data.user?.phone || null;
}

/** One reminder: phone, claim, send, record. A failed phone read claims nothing, so the next run retries. */
async function remind(
  db: Db,
  due: DueReminder,
  firstName: string,
  today: string,
): Promise<{ outcome: Outcome; recorded: boolean }> {
  const phone = await loginPhone(db, due.traineeId);
  if (phone === undefined) return { outcome: "deferred", recorded: true };
  if (!(await claim(db, due, today))) return { outcome: "taken", recorded: true };
  if (phone === null) return { outcome: "no_phone", recorded: await record(db, due, today, { skip_reason: "no_phone" }) };

  const result = await sendPostWorkoutReminder(formatPhoneToInternational(phone), { firstName }).catch((error: unknown) => ({
    success: false as const,
    messageId: undefined,
    error: error instanceof Error ? error.message : String(error),
  }));
  const outcome = result.success
    ? { message_id: result.messageId ?? "sent" }
    : { skip_reason: `whatsapp_failed: ${result.error ?? "unknown"}`.slice(0, 500) };
  return { outcome: result.success ? "sent" : "failed", recorded: await record(db, due, today, outcome) };
}

/**
 * Sends today's due post-workout form reminders (see `reminderCandidates()`
 * and `dueReminders()`): one WhatsApp per trainee per Israel day, to the
 * login phone, claimed before it goes out so a rerun never sends twice. A
 * failed send is recorded and not retried; a failed phone read or a run out
 * of time claims nothing, so the next run tries again. Nothing is claimed
 * while the template is unnamed.
 */
export async function sendPostWorkoutReminders(db: Db, today: string, now: Date): Promise<ReminderRunResult> {
  if (!postWorkoutTemplateConfigured()) return { skipped: "template_not_configured" };
  const deadline = Date.now() + BUDGET_MS;

  // The small reads first: most runs end here, before the day's roster is read.
  const [shifts, reports, reminded] = await Promise.all([
    endedShifts(db, today, now),
    db.from("trainer_shift_reports").select("trainer_id, worked_on_trainee_ids").eq("report_date", today),
    remindersTable(db).select("trainee_id").eq("reminder_date", today) as Promise<{
      data: { trainee_id: string }[] | null;
      error: unknown;
    }>,
  ]);
  if (shifts === null || reports.error || reminded.error) {
    if (reports.error) console.error("[post-workout-reminders] reports read failed:", reports.error);
    if (reminded.error) console.error("[post-workout-reminders] reminders read failed:", reminded.error);
    return { skipped: "read_failed" };
  }
  const filedReports: FiledReport[] = (reports.data ?? []).map((r) => ({
    trainerId: r.trainer_id,
    traineeIds: r.worked_on_trainee_ids ?? [],
  }));
  if (shifts.length === 0 && filedReports.length === 0) return { due: 0, outcomes: {} };

  let slots: RosterSlot[] = [];
  if (shifts.length > 0) {
    const read = await db.from("daily_schedule_slots").select(ROSTER_SLOT_SELECT).eq("schedule_date", today);
    if (read.error) {
      console.error("[post-workout-reminders] slots read failed:", read.error);
      return { skipped: "read_failed" };
    }
    slots = (read.data ?? []) satisfies RosterSlot[];
  }

  const remindedIds = new Set((reminded.data ?? []).map((r) => r.trainee_id));
  const candidates = reminderCandidates(shifts, slots, filedReports).filter((c) => !remindedIds.has(c.traineeId));
  if (candidates.length === 0) return { due: 0, outcomes: {} };

  const checks = await traineeChecks(
    db,
    candidates.map((c) => c.traineeId),
    today,
    now,
  );
  if (!checks) return { skipped: "read_failed" };

  const due = dueReminders(candidates, { eligible: checks.names, filled: checks.filled, reminded: remindedIds }).slice(
    0,
    MAX_PER_RUN,
  );
  const results = await runUntil(due, CONCURRENCY, deadline, (reminder) =>
    remind(db, reminder, firstNameOf(checks.names.get(reminder.traineeId) ?? null), today),
  );

  const notStarted: Tally = due.length > results.length ? { deferred: due.length - results.length } : {};
  const outcomes = results.reduce<Tally>(
    (acc, r) => ({
      ...acc,
      [r.outcome]: (acc[r.outcome] ?? 0) + 1,
      ...(r.recorded ? {} : { unrecorded: (acc.unrecorded ?? 0) + 1 }),
    }),
    notStarted,
  );
  return { due: due.length, outcomes };
}
