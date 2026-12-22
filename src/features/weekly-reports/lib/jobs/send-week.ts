import "server-only";

import { readAllPages, readInChunks } from "@/lib/supabase/in-chunks";
import type { WhatsAppResult } from "@/lib/whatsapp/api";
import {
  playerTemplateConfigured,
  sendMissedYou,
  sendPlayerReport,
  sendWeeklyReport,
  weeklyTemplateConfigured,
} from "@/lib/whatsapp/plan-templates";
import { revalidateWeeklyReports } from "../cache-tags";
import {
  parentDelivery,
  playerDelivery,
  type ParentDelivery,
  type PlayerSkipReason,
  type SkipReason,
} from "../delivery";
import { firstNameOf } from "../fill-name";
import { buildReportUrl, reportLinkCode } from "../report-link";
import { inboxNote } from "../inbox-note";
import { recordSystemMessage } from "@/features/service-bot/lib/record-system";
import type { HoldReason } from "../fact-sheet/types";
import type { Db } from "../queries/read";
import { holdLateSensitive } from "../queries/sensitive-recheck";
import { loadStoppedTrainees } from "../queries/stops";
import { holdReasonsOf } from "../queries/stored";
import { lastCompletedWeekStart } from "../report-week";

/**
 * A send window (Friday 12:00, Sunday to Thursday 09:00): every approved
 * Weekly report and "התגעגענו" of the current Report week goes out. An
 * approval inside sendsOnApproval()'s hours sends just the rows it approved,
 * through the same path. The player sees it from the moment its row is sent;
 * the parent gets the WhatsApp template when parentDelivery() allows it, and
 * for a Weekly report the player gets their own when playerDelivery() does.
 *
 * Each row is claimed with one conditional update before anything is sent,
 * so a window that runs twice, or two runs that overlap, send nothing twice.
 * A row is sent at most once: a WhatsApp failure after the claim is recorded
 * on the row, never retried, for the parent and the player each.
 */

type SendKind = "report" | "missed_you";

/** "absent" rows are a staff list and never go out. */
const SEND_KINDS: readonly SendKind[] = ["report", "missed_you"];

/** Enough of a WhatsApp error for the queue's skip line. */
const ERROR_TEXT_MAX = 300;

const LOG = "[weekly-reports-send]";

interface ApprovedRow {
  id: string;
  traineeId: string;
  kind: SendKind;
  holdReasons: HoldReason[];
}

interface ParentProfile {
  full_name: string | null;
  birthdate: string | null;
  guardian_phone: string | null;
  guardian_not_needed: boolean;
  /** The player's own number, for the player's message. */
  phone: string | null;
}

type ParentMessage = { kind: "report"; reportUrl: string } | { kind: "missed_you" };

type Delivery = { send: false; reason: SkipReason } | { send: true; phone: string; message: ParentMessage };

/** `linkCode`: the player's report token, the dynamic part of the template's URL button. */
type PlayerPlan = { send: false; reason: PlayerSkipReason } | { send: true; phone: string; linkCode: string };

/** Both messages of a row, worked out before its claim; the player's only for a Weekly report. */
interface RowPlan {
  parent: Delivery;
  player: PlayerPlan | null;
}

type ParentResult = { sent: true } | { sent: false; reason: SkipReason };
type PlayerResult = { sent: true } | { sent: false; reason: PlayerSkipReason };

type RowOutcome =
  | { type: "sent"; parent: ParentResult; player: PlayerResult | null }
  | { type: "taken" }
  | { type: "failed" }
  | { type: "deferred" };

export interface SendResult {
  weekStart: string;
  /** Approved rows of the week when the run read them. */
  approved: number;
  /** Rows this run claimed: sent, and shown to the player. */
  sent: number;
  /** Parent messages WhatsApp accepted. */
  parentMessages: number;
  /** Sent rows whose parent got no message, by reason. */
  skipped: Record<SkipReason, number>;
  /** Player messages WhatsApp accepted. */
  playerMessages: number;
  /** Sent Weekly reports whose player got no message, by reason. */
  playerSkipped: Record<PlayerSkipReason, number>;
  /** Rows another run sent first, or staff held after the read. */
  taken: number;
  /**
   * Rows that hit an error, logged. One that failed before its claim (the
   * report link, the claim itself) stays approved for the next window.
   */
  failed: number;
  /** Rows left approved because the run reached its deadline. */
  deferred: number;
}

function isSendKind(kind: string): kind is SendKind {
  return kind === "report" || kind === "missed_you";
}

/** The week's approved rows, or only those of `reportIds` when given. */
async function loadApprovedRows(db: Db, weekStart: string, reportIds?: readonly string[]): Promise<ApprovedRow[]> {
  const query = () =>
    db
      .from("weekly_reports")
      .select("id, trainee_id, kind, hold_reasons")
      .eq("week_start", weekStart)
      .eq("status", "approved")
      .in("kind", SEND_KINDS)
      .order("id");
  const { data, error } = reportIds ? await readInChunks(reportIds, "id", query) : await readAllPages(query);
  if (error) throw new Error(`load approved reports failed: ${error.message}`);
  return data.flatMap((row) =>
    isSendKind(row.kind)
      ? [{ id: row.id, traineeId: row.trainee_id, kind: row.kind, holdReasons: holdReasonsOf(row.hold_reasons) }]
      : [],
  );
}

async function loadParentProfiles(db: Db, traineeIds: readonly string[]): Promise<Map<string, ParentProfile>> {
  if (traineeIds.length === 0) return new Map();
  const { data, error } = await readInChunks(traineeIds, "id", () =>
    db.from("profiles").select("id, full_name, birthdate, guardian_phone, guardian_not_needed, phone"),
  );
  if (error) throw new Error(`load profiles failed: ${error.message}`);
  return new Map(data.map((profile) => [profile.id, profile]));
}

/**
 * Takes the row for this run: approved becomes sent in one conditional
 * update. Two runs racing for a row queue on its lock, and the second finds
 * it no longer approved and gets no row back; so does a run whose row staff
 * held after the read. Only the run that gets the row back may send.
 */
async function claimRow(db: Db, reportId: string): Promise<"claimed" | "taken" | "failed"> {
  const { data, error } = await db
    .from("weekly_reports")
    .update({ status: "sent", sent_at: new Date().toISOString() })
    .eq("id", reportId)
    .eq("status", "approved")
    .select("id");
  if (error) {
    console.error(`${LOG} claim failed for report ${reportId}:`, error.message);
    return "failed";
  }
  return (data ?? []).length > 0 ? "claimed" : "taken";
}

/** Records what happened to the parent or the player message on a row this run sent. */
async function stampRow(
  db: Db,
  reportId: string,
  stamp:
    | { parent_message_id: string | null }
    | { parent_skip_reason: string }
    | { player_message_id: string | null }
    | { player_skip_reason: string },
): Promise<void> {
  const { error } = await db.from("weekly_reports").update(stamp).eq("id", reportId);
  if (error) console.error(`${LOG} stamp failed for report ${reportId}:`, error.message);
}

async function sendToParent(phone: string, childName: string, message: ParentMessage): Promise<WhatsAppResult> {
  try {
    return message.kind === "report"
      ? await sendWeeklyReport(phone, { childName, reportUrl: message.reportUrl })
      : await sendMissedYou(phone, { childName });
  } catch (error) {
    // getConfig() throws when WhatsApp itself is not configured.
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}

function parentPlan(row: ApprovedRow, profile: ParentProfile | undefined, today: string): ParentDelivery {
  return parentDelivery({
    guardianPhone: profile?.guardian_phone ?? null,
    guardianNotNeeded: profile?.guardian_not_needed ?? false,
    birthdate: profile?.birthdate ?? null,
    today,
    templateConfigured: weeklyTemplateConfigured(row.kind),
  });
}

function parentMessage(row: ApprovedRow): ParentMessage {
  return row.kind === "report" ? { kind: "report", reportUrl: buildReportUrl(row.id) } : { kind: "missed_you" };
}

/**
 * The player's message: a Weekly report only, to the player's own number,
 * unless the parent's message goes to that same number.
 */
function playerPlan(row: ApprovedRow, profile: ParentProfile | undefined, parent: Delivery): PlayerPlan | null {
  if (row.kind !== "report") return null;
  const plan = playerDelivery({
    playerPhone: profile?.phone ?? null,
    parentPhone: parent.send ? parent.phone : null,
    templateConfigured: playerTemplateConfigured(),
  });
  return plan.send ? { send: true, phone: plan.phone, linkCode: reportLinkCode(row.id, "player") } : plan;
}

/**
 * Everything both messages need, worked out before the claim: a report link
 * that cannot be signed (no PLAN_RENEWAL_TOKEN_SECRET) leaves the row
 * approved for the next window instead of sending it without its link.
 */
function prepareDelivery(row: ApprovedRow, profile: ParentProfile | undefined, today: string): RowPlan | "failed" {
  try {
    const plan = parentPlan(row, profile, today);
    const parent: Delivery = plan.send ? { send: true, phone: plan.phone, message: parentMessage(row) } : plan;
    return { parent, player: playerPlan(row, profile, parent) };
  } catch (error) {
    console.error(`${LOG} report link failed for report ${row.id}:`, error);
    return "failed";
  }
}

function failureDetail(result: WhatsAppResult): string {
  return (result.error ?? "unknown error").slice(0, ERROR_TEXT_MAX);
}

async function deliverParent(db: Db, row: ApprovedRow, childName: string, delivery: Delivery): Promise<ParentResult> {
  if (!delivery.send) {
    await stampRow(db, row.id, { parent_skip_reason: delivery.reason });
    return { sent: false, reason: delivery.reason };
  }
  const result = await sendToParent(delivery.phone, childName, delivery.message);
  if (!result.success) {
    const detail = failureDetail(result);
    console.error(`${LOG} WhatsApp failed for report ${row.id}:`, detail);
    await stampRow(db, row.id, { parent_skip_reason: `whatsapp_failed: ${detail}` });
    return { sent: false, reason: "whatsapp_failed" };
  }
  await Promise.all([
    stampRow(db, row.id, { parent_message_id: result.messageId ?? null }),
    recordSystemMessage(
      db,
      {
        phone: delivery.phone,
        sent: result,
        body: inboxNote({ kind: delivery.message.kind, to: "parent", firstName: childName }),
      },
      `${LOG} report ${row.id}:`,
    ),
  ]);
  return { sent: true };
}

async function sendToPlayer(phone: string, firstName: string, linkCode: string): Promise<WhatsAppResult> {
  try {
    return await sendPlayerReport(phone, { firstName, linkCode });
  } catch (error) {
    // getConfig() throws when WhatsApp itself is not configured.
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}

async function deliverPlayer(db: Db, row: ApprovedRow, firstName: string, plan: PlayerPlan): Promise<PlayerResult> {
  if (!plan.send) {
    await stampRow(db, row.id, { player_skip_reason: plan.reason });
    return { sent: false, reason: plan.reason };
  }
  const result = await sendToPlayer(plan.phone, firstName, plan.linkCode);
  if (!result.success) {
    const detail = failureDetail(result);
    console.error(`${LOG} player WhatsApp failed for report ${row.id}:`, detail);
    await stampRow(db, row.id, { player_skip_reason: `whatsapp_failed: ${detail}` });
    return { sent: false, reason: "whatsapp_failed" };
  }
  await Promise.all([
    stampRow(db, row.id, { player_message_id: result.messageId ?? null }),
    recordSystemMessage(
      db,
      { phone: plan.phone, sent: result, body: inboxNote({ kind: "report", to: "player", firstName }) },
      `${LOG} report ${row.id}:`,
    ),
  ]);
  return { sent: true };
}

async function sendRow(db: Db, row: ApprovedRow, profile: ParentProfile | undefined, today: string): Promise<RowOutcome> {
  const plan = prepareDelivery(row, profile, today);
  if (plan === "failed") return { type: "failed" };

  const claim = await claimRow(db, row.id);
  if (claim !== "claimed") return { type: claim };

  const firstName = firstNameOf(profile?.full_name ?? null);
  const parent = await deliverParent(db, row, firstName, plan.parent);
  const player = plan.player ? await deliverPlayer(db, row, firstName, plan.player) : null;
  return { type: "sent", parent, player };
}

/** One row's error is logged and counted, never thrown, so the rows after it still go. */
async function sendRowSafely(
  db: Db,
  row: ApprovedRow,
  profile: ParentProfile | undefined,
  today: string,
): Promise<RowOutcome> {
  try {
    return await sendRow(db, row, profile, today);
  } catch (error) {
    console.error(`${LOG} unexpected error for report ${row.id}:`, error);
    return { type: "failed" };
  }
}

function tally(weekStart: string, approved: number, outcomes: readonly RowOutcome[]): SendResult {
  const count = (type: RowOutcome["type"]) => outcomes.filter((o) => o.type === type).length;
  const sentRows = outcomes.flatMap((o) => (o.type === "sent" ? [o] : []));
  const parents = sentRows.map((o) => o.parent);
  const players = sentRows.flatMap((o) => (o.player ? [o.player] : []));
  const parentSkipped = (reason: SkipReason) => parents.filter((p) => !p.sent && p.reason === reason).length;
  const playerSkipped = (reason: PlayerSkipReason) => players.filter((p) => !p.sent && p.reason === reason).length;
  return {
    weekStart,
    approved,
    sent: sentRows.length,
    parentMessages: parents.filter((p) => p.sent).length,
    skipped: {
      no_template: parentSkipped("no_template"),
      no_phone: parentSkipped("no_phone"),
      adult: parentSkipped("adult"),
      whatsapp_failed: parentSkipped("whatsapp_failed"),
    },
    playerMessages: players.filter((p) => p.sent).length,
    playerSkipped: {
      no_phone: playerSkipped("no_phone"),
      same_phone: playerSkipped("same_phone"),
      no_template: playerSkipped("no_template"),
      whatsapp_failed: playerSkipped("whatsapp_failed"),
    },
    taken: count("taken"),
    failed: count("failed"),
    deferred: count("deferred"),
  };
}

/** The queue and its badge; the rows are already sent, so a failure here is only logged. */
function refreshQueue(): void {
  try {
    revalidateWeeklyReports();
  } catch (error) {
    console.error(`${LOG} revalidate failed:`, error);
  }
}

/**
 * Sends the current Report week's approved rows, one at a time, or only
 * those of `reportIds` (an approval sending what it approved). A row's
 * failure is logged and counted, never thrown; only a failed read of the
 * week throws, before anything is claimed. Past `deadline` (epoch ms) no new
 * row is claimed, so a slow WhatsApp never leaves a row half sent when the
 * function is stopped; the rest go in the next window.
 */
export async function sendWeek(
  db: Db,
  today: string,
  deadline = Number.POSITIVE_INFINITY,
  reportIds?: readonly string[],
): Promise<SendResult> {
  const weekStart = lastCompletedWeekStart(today);
  if (reportIds?.length === 0) return tally(weekStart, 0, []);
  const [loadedRows, stopped] = await Promise.all([loadApprovedRows(db, weekStart, reportIds), loadStoppedTrainees(db)]);
  // A stop closes the waiting rows itself; this catches one made while the job was writing them.
  const approvedRows = loadedRows.filter((row) => !stopped.has(row.traineeId));
  // The last check before a family reads it: a caution tag or sensitive Shift
  // report entry filed after the report was approved holds it for a person.
  const late = await holdLateSensitive(
    db,
    weekStart,
    approvedRows
      .filter((row) => row.kind === "report")
      .map((row) => ({ id: row.id, traineeId: row.traineeId, status: "approved", holdReasons: row.holdReasons })),
  );
  if (late.size > 0) console.warn(`${LOG} held ${late.size} report(s) with sensitive data added after approval`);
  const rows = approvedRows.filter((row) => !late.has(row.id));
  const profiles = await loadParentProfiles(db, [...new Set(rows.map((row) => row.traineeId))]);

  let outcomes: readonly RowOutcome[] = [];
  for (const row of rows) {
    const outcome: RowOutcome =
      Date.now() >= deadline ? { type: "deferred" } : await sendRowSafely(db, row, profiles.get(row.traineeId), today);
    outcomes = [...outcomes, outcome];
  }

  const result = tally(weekStart, rows.length, outcomes);
  if (result.sent > 0 || late.size > 0) refreshQueue();
  return result;
}
