import "server-only";

import { getBranchScopeAction, verifyAdminOrTrainer } from "@/lib/actions/shared";
import { isBranchManager } from "@/lib/branches/branch-scope";
import { createAdminClient } from "@/lib/supabase/admin";
import { unique } from "@/lib/utils/collections";
import { firstWord } from "@/lib/utils/profile";
import { israelToday } from "@/lib/utils/tasks";
import { arrangeBoard, boardSummary, type BoardKind, type BoardSection } from "./arrange";
import { branchSignalTasks, signalMatrix, type BranchSignal, type MatrixRow } from "./rules/branch-signals";
import type { TeamReportRow } from "./rules/shift-reports";
import type { BranchColumn, StaffTask } from "./types";
import { absentPlayers } from "./sources/absence";
import { endingWithoutCall, longFreezes, openPaymentLinks, unsignedAgreements } from "./sources/branch";
import { myLeadCallbacks } from "./sources/callbacks";
import type { Db } from "./sources/db";
import { waitingLeadTasks } from "./sources/leads";
import { onlineWork } from "./sources/online";
import { myAssignedTasks, myRetentionCalls, myUndocumentedCalls, pendingWeeklyReports } from "./sources/personal";
import { chargingOrders, doneTasksForReview, pendingShiftRequests } from "./sources/review";
import { myShiftTasks, teamReports } from "./sources/shifts";
import { trainingWork } from "./sources/training";
import { waitingConversations } from "./sources/whatsapp";
import { unassignedWhatsappTask, whatsappSignals } from "./rules/whatsapp";

/**
 * The /admin board: every task source the viewer's role reads, run at once.
 * A source that fails is named on the board and the rest still show.
 */

export interface StaffBoard {
  readonly kind: BoardKind;
  readonly firstName: string;
  /** Who the board is for, under the date: "מנהל סניף קריית אתא". */
  readonly roleLine: string;
  readonly sections: readonly BoardSection[];
  readonly summary: string;
  /** Shift reports per trainer, for managers and admins. */
  readonly team: { readonly title: string; readonly rows: readonly TeamReportRow[] } | null;
  /** The admin's table: branch signals counted per branch. */
  readonly matrix: { readonly branches: readonly BranchColumn[]; readonly rows: readonly MatrixRow[] } | null;
  /** Hebrew names of the sources that could not be read. */
  readonly failed: readonly string[];
}

type Settled<T> = { ok: true; value: T } | { ok: false; label: string };

async function settle<T>(label: string, work: () => Promise<T>): Promise<Settled<T>> {
  try {
    return { ok: true, value: await work() };
  } catch (err) {
    console.error(`[staff-tasks] ${label} failed:`, err);
    return { ok: false, label };
  }
}

async function activeBranches(db: Db): Promise<(BranchColumn & { readonly isOnline: boolean })[]> {
  const { data, error } = await db.from("branches").select("id, name_he, is_online").eq("is_active", true).order("order_index");
  if (error) throw new Error(`branches: ${error.message}`);
  return (data ?? []).map((b) => ({ id: b.id, name: b.name_he, isOnline: b.is_online }));
}


/** `{ error }` means the viewer is not staff. A failed read of their branches throws. */
export async function loadStaffBoard(): Promise<StaffBoard | { error: string }> {
  const { error, user, profile } = await verifyAdminOrTrainer();
  if (error) return { error };
  const scopeResult = await getBranchScopeAction();
  // A staff member whose branches cannot be read gets the error screen with a
  // retry, not the trainee app: the board would show the wrong branches.
  if ("error" in scopeResult) throw new Error(`branch scope: ${scopeResult.error}`);

  const role = profile!.role as "admin" | "trainer";
  const userId = user!.id;
  const managed = scopeResult.data.managedBranchIds;
  const { scope } = scopeResult.data;
  const reportScope = scope.kind === "all" ? null : [...scope.ids];
  const kind: BoardKind = role === "admin" ? "admin" : isBranchManager(role, managed) ? "manager" : "trainer";
  const today = israelToday();
  const now = new Date();
  const db = createAdminClient();

  // The branches whose signals this board reads: a manager's own, an admin's all.
  const signalBranches: readonly string[] | null | undefined =
    kind === "admin" ? null : kind === "manager" ? managed : undefined;

  const branchesRead = settle("סניפים", () => activeBranches(db));
  const taskReads: Promise<Settled<StaffTask[]>>[] = [
    settle("דוחות סוף משמרת", () => myShiftTasks(db, userId, today)),
    settle("משימות", () => myAssignedTasks(db, userId, today)),
    settle("שיחות שימור", () => myRetentionCalls(db, userId, today)),
    settle("שיחות לתיעוד", () => myUndocumentedCalls(db, userId, now, today)),
    settle("דוחות שבועיים", () => pendingWeeklyReports(db, reportScope, now)),
    settle("לידים לחזור אליהם", () => myLeadCallbacks(db, userId, today, now)),
    kind === "admin"
      ? settle("לידים", () => waitingLeadTasks(db, null, today, "review"))
      : settle("לידים", () => waitingLeadTasks(db, userId, today, "mine")),
  ];
  if (kind === "admin") {
    taskReads.push(
      settle("משימות שנסגרו", () => doneTasksForReview(db, today)),
      settle("בקשות לתיקון שעות", () => pendingShiftRequests(db, today)),
      settle("תשלומים בבדיקה", () => chargingOrders(db, now)),
    );
  }
  const trainingRead = settle("יומן", () => trainingWork(db, userId, signalBranches, today, now));
  const signalReads: Promise<Settled<BranchSignal[]>>[] =
    signalBranches === undefined
      ? []
      : [
          settle("הסכמים", () => unsignedAgreements(db, signalBranches, today)),
          settle("קישורי תשלום", () => openPaymentLinks(db, signalBranches, today)),
          settle("הקפאות", () => longFreezes(db, signalBranches, today)),
          settle("מסתיימים בקרוב", () => endingWithoutCall(db, signalBranches)),
        ];
  // Every staff member sees the players of their own branches who stopped
  // coming (owner, 2026-12-09), not only managers: it is read on the caller's
  // scope, not on signalBranches.
  const absenceRead = settle("שחקנים שלא מגיעים", () => absentPlayers(db, reportScope));
  // The online coaches' work (online track, stage 4) is read on the caller's
  // scope too: an online coach is usually a plain trainer of that branch.
  // It starts from the board's own branch read, so it adds no branches query.
  const onlineRead = settle("אונליין", async () => {
    const read = await branchesRead;
    if (!read.ok) throw new Error("branches unread");
    return onlineWork(db, read.value.filter((b) => b.isOnline).map((b) => b.id), reportScope, today);
  });
  const teamRead = signalBranches === undefined ? null : settle("דוחות הצוות", () => teamReports(db, signalBranches, today));
  // Waiting WhatsApp conversations: a branch's are its signal; those with no
  // branch yet are the admins' own task.
  const whatsappRead =
    signalBranches === undefined ? null : settle("שיחות וואטסאפ", () => waitingConversations(db, signalBranches));

  const [branches, tasksSettled, training, signalsSettled, scopeSignals, team, whatsapp] = await Promise.all([
    branchesRead,
    Promise.all(taskReads),
    trainingRead,
    Promise.all(signalReads),
    Promise.all([absenceRead, onlineRead]),
    teamRead,
    whatsappRead,
  ]);

  const failed = [
    branches,
    ...tasksSettled,
    training,
    ...signalsSettled,
    ...scopeSignals,
    ...(team ? [team] : []),
    ...(whatsapp ? [whatsapp] : []),
  ].flatMap((s) => (s.ok ? [] : [s.label]));
  const waitingChats = whatsapp?.ok ? whatsapp.value : [];
  const signals = [
    ...(training.ok ? training.value.signals : []),
    ...[...signalsSettled, ...scopeSignals].flatMap((s) => (s.ok ? s.value : [])),
    ...whatsappSignals(waitingChats),
  ];
  const branchList = branches.ok ? branches.value : [];
  const nameOf = (id: string) => branchList.find((b) => b.id === id)?.name ?? "";
  // The other signals are read only for a manager's own branches (none for a
  // trainer), so every signal read here is the viewer's; an admin gets them
  // as the branch table instead.
  const ownBranches = unique([...(reportScope ?? branchList.map((b) => b.id)), ...managed]);

  const tasks: StaffTask[] = [
    ...tasksSettled.flatMap((s) => (s.ok ? s.value : [])),
    ...(training.ok ? training.value.personal : []),
    ...(kind === "admin" ? unassignedWhatsappTask(waitingChats, today) : branchSignalTasks(signals, ownBranches, today)),
  ];

  const managedNames = managed.map(nameOf).filter((n) => n !== "");
  const branchTitle =
    kind === "admin" ? "הסניפים" : managedNames.length === 1 ? `הסניף: ${managedNames[0]}` : "הסניפים שלך";
  const roleLine =
    kind === "admin"
      ? "אדמין"
      : kind === "manager"
        ? managedNames.length === 1
          ? `מנהל סניף ${managedNames[0]}`
          : "מנהל סניפים"
        : "מאמן";

  const matrixBranches = kind === "admin" ? branchList : [];
  return {
    kind,
    firstName: firstWord(profile!.full_name),
    roleLine,
    sections: arrangeBoard(tasks, kind, branchTitle),
    summary: boardSummary(tasks, failed.length > 0),
    team: team && team.ok ? { title: kind === "admin" ? "דוחות סוף משמרת" : "דוחות הצוות", rows: team.value } : null,
    matrix:
      kind === "admin"
        ? { branches: matrixBranches, rows: signalMatrix(signals, matrixBranches.map((b) => b.id)) }
        : null,
    failed,
  };
}
