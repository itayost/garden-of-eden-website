import "server-only";

import { loadCallerAttempts } from "@/features/call-reminders/lib/queries";
import { reminderState } from "@/features/call-reminders/lib/rules";
import { weeklyReportsCount } from "@/features/weekly-reports/lib/badge";
import { approvalSendLabel, sendsOnApproval } from "@/features/weekly-reports/lib/report-week";
import { reportMonthOf } from "@/lib/retention/note-key";
import { addDays } from "@/lib/utils/iso-date";
import { getIsraelTime } from "@/lib/utils/israel-time";
import type { StaffTask } from "../types";
import {
  assignedTasks,
  retentionCallsTask,
  undocumentedCallsTask,
  weeklyReportsTask,
  type OpenTaskRow,
} from "../rules/personal";
import { rowsOrThrow, type Db } from "./db";

/** Open tasks a manager or admin assigned to the viewer. */
export async function myAssignedTasks(db: Db, userId: string, today: string): Promise<StaffTask[]> {
  const rows = await db
    .from("trainer_tasks")
    .select("id, title, due_date, created_by_name")
    .eq("assigned_to", userId)
    .eq("status", "open")
    .order("due_date")
    .limit(50)
    .then((r) => rowsOrThrow<OpenTaskRow>(r, "trainer tasks"));
  return assignedTasks(rows, today);
}

/**
 * Retention notes assigned to the viewer, last month to next, with no note
 * written and no call logged on that person in that month.
 */
export async function myRetentionCalls(db: Db, userId: string, today: string): Promise<StaffTask[]> {
  const fromMonth = reportMonthOf(addDays(reportMonthOf(today), -1));
  const notes = await db
    .from("retention_notes")
    .select("id, report_month, trainee_phone, trainee_name, note, note_color")
    .eq("assigned_trainer_id", userId)
    .gte("report_month", fromMonth)
    .order("report_month")
    .limit(200)
    .then((r) =>
      rowsOrThrow<{
        id: string;
        report_month: string;
        trainee_phone: string;
        trainee_name: string;
        note: string;
        note_color: string;
      }>(r, "retention notes"),
    );
  const open = notes.filter((n) => n.note.trim() === "" && n.note_color !== "green");
  if (open.length === 0) return [];
  const calls = await db
    .from("retention_call_log")
    .select("report_month, trainee_phone")
    .in("trainee_phone", [...new Set(open.map((n) => n.trainee_phone))])
    .gte("report_month", fromMonth)
    .then((r) => rowsOrThrow<{ report_month: string; trainee_phone: string }>(r, "retention calls"));
  const called = new Set(calls.map((c) => `${c.report_month}|${c.trainee_phone}`));
  return retentionCallsTask(
    open
      .filter((n) => !called.has(`${n.report_month}|${n.trainee_phone}`))
      .map((n) => ({ id: n.id, traineeName: n.trainee_name, reportMonth: n.report_month })),
  );
}

/** Calls the viewer started from the app and did not document: the same rule as the reminder popup. */
export async function myUndocumentedCalls(db: Db, userId: string, now: Date, today: string): Promise<StaffTask[]> {
  const loaded = await loadCallerAttempts(db, userId, now.getTime());
  if ("error" in loaded) throw new Error(`call attempts: ${loaded.error}`);
  const { due } = reminderState(loaded.attempts, loaded.docs, now.getTime());
  return undocumentedCallsTask(
    due.map((d) => ({ id: d.attemptId, contactName: d.contactName, startedAt: d.startedAt, kind: d.target.kind })),
    today,
  );
}

/** The current week's reports waiting for a person (held or pending) in the viewer's branches. */
export async function pendingWeeklyReports(now: Date): Promise<StaffTask[]> {
  // Held reports wait for a person too: the queue lists them first under לטיפול.
  const pending = await weeklyReportsCount(["held", "pending"]);
  const israelNow = getIsraelTime(now);
  return weeklyReportsTask({
    pending,
    sendLabel: approvalSendLabel(israelNow),
    sendsNow: sendsOnApproval(israelNow),
  });
}
