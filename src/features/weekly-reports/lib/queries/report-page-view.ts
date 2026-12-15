/**
 * What `/report/[token]` shows: one sent Weekly report, for the parent or the
 * player as the token says, read with the service role after the page
 * verified the signed token. Only a row that is a report and was sent is
 * read; anything else, or a failed read, gives null and the page shows its
 * one notice.
 *
 * The text's parts and their pictures, the Goals and the body block come
 * from the stored Fact sheet, the drills from the Development book by the
 * report's chosen ids, the cover photo from the profile, and the parent's plan
 * box from the Plan queue, read now. Only the approved text is the model's.
 * Staff see the same story before it is sent through `loadReportPreview()`.
 */
import "server-only";

import { trackForUser } from "@/features/branches/lib/track";
import { readDrillsByIds } from "@/features/development-book/lib/queries/drill-pool";
import { loadPlanQueues } from "@/features/plans/lib/queries";
import { buildRenewalUrl } from "@/features/plans/lib/renewal-link";
import { isInPerson } from "@/lib/branches/track";
import { onlinePaymentsOpen } from "@/lib/payments/online-payments";
import type { BodyFacts, DrillCandidate, FactSheet, GoalFact } from "../fact-sheet/types";
import { fillName, firstNameOf } from "../fill-name";
import type { ReportAudience } from "../report-token";
import type { PlanSummary } from "../report-view";
import { reportPhoto, storyPieces, type ReportPhoto, type StoryPiece } from "../story";
import type { Db } from "./read";
import { offeredDrillIds, storedSheetOf } from "./stored";

const LOG = "[weekly-reports] report page";

export interface ParentPlan extends PlanSummary {
  /** `/join?renew=`, only when the Plan renews on the site and payments are open. */
  renewUrl: string | null;
}

export interface ReportPageView {
  audience: ReportAudience;
  firstName: string;
  weekStart: string;
  /** The parent's or the player's text, with the first name filled in, cut into the story's parts. */
  pieces: StoryPiece[];
  /** The cover photo, only from the project's own avatar storage. */
  photo: ReportPhoto | null;
  goals: GoalFact[];
  body: BodyFacts | null;
  drills: DrillCandidate[];
  /** The parent's page only. */
  plan: ParentPlan | null;
  /** The player's page: an online-only player has no booking, so the last card links to their workouts. */
  onlineOnly: boolean;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** The chosen drills, in the report's order; a drill with no name is left out. */
async function readDrills(db: Db, sheet: FactSheet | null, chosen: readonly string[]): Promise<DrillCandidate[]> {
  const ids = sheet ? offeredDrillIds(sheet, chosen) : [];
  if (ids.length === 0) return [];
  try {
    return await readDrillsByIds(db, ids);
  } catch (error) {
    console.error(`${LOG}: drills read failed:`, errorText(error));
    return [];
  }
}

/**
 * Sessions left and the queue's end date, read now. The renewal link names
 * the Plan the queue shows, and is offered only when that Plan was not paid
 * in Arbox (it renews there) and payments on the site are open.
 */
async function readPlan(db: Db, traineeId: string, today: string): Promise<ParentPlan | null> {
  try {
    const view = (await loadPlanQueues(db, [traineeId], today)).get(traineeId);
    if (!view) return null;
    const renewUrl = !view.plan.paidInArbox && onlinePaymentsOpen() ? buildRenewalUrl(view.plan.id) : null;
    return { sessionsLeft: view.sessionsLeft, endsOn: view.endsOn, status: view.status, renewUrl };
  } catch (error) {
    console.error(`${LOG}: plan read failed:`, errorText(error));
    return null;
  }
}

const OPEN_STAMP = {
  parent: "parent_first_opened_at",
  player: "player_first_opened_at",
} as const;

/**
 * The first open, once: a later open finds the stamp and changes nothing. The
 * player's page and the player's dashboard card share the player's stamp.
 */
async function recordOpen(db: Db, reportId: string, audience: ReportAudience): Promise<void> {
  const column = OPEN_STAMP[audience];
  const { error } = await db
    .from("weekly_reports")
    .update({ [column]: new Date().toISOString() })
    .eq("id", reportId)
    .is(column, null);
  if (error) console.error(`${LOG}: ${audience} open stamp failed:`, error.message);
}

interface ReadOptions {
  /** The public page shows only a sent report; the staff preview shows any written one. */
  sentOnly: boolean;
  /** Stamp the reader's first open; never for a link preview or a staff preview. */
  stampOpen: boolean;
}

async function readView(
  db: Db,
  reportId: string,
  audience: ReportAudience,
  today: string,
  { sentOnly, stampOpen }: ReadOptions,
): Promise<ReportPageView | null> {
  const query = db
    .from("weekly_reports")
    .select(
      "id, trainee_id, week_start, parent_text, player_text, fact_sheet, drill_ids, parent_first_opened_at, player_first_opened_at, trainee:profiles!weekly_reports_trainee_id_fkey(full_name, avatar_url, processed_avatar_url)",
    )
    .eq("id", reportId)
    .eq("kind", "report");
  const { data: row, error } = await (sentOnly ? query.eq("status", "sent") : query).maybeSingle();
  if (error) {
    console.error(`${LOG}: weekly_reports read failed:`, error.message);
    return null;
  }
  const text = (audience === "parent" ? row?.parent_text : row?.player_text)?.trim();
  if (!row || !text) return null;

  const opened = audience === "parent" ? row.parent_first_opened_at : row.player_first_opened_at;
  const stored = storedSheetOf(row.fact_sheet);
  const [drills, plan, track] = await Promise.all([
    readDrills(db, stored?.sheet ?? null, row.drill_ids),
    audience === "parent" ? readPlan(db, row.trainee_id, today) : Promise.resolve(null),
    audience === "player" ? trackForUser(row.trainee_id) : Promise.resolve(null),
    stampOpen && opened === null ? recordOpen(db, row.id, audience) : Promise.resolve(),
  ]);

  const firstName = firstNameOf(row.trainee?.full_name ?? null);
  const trainee = row.trainee;
  return {
    audience,
    firstName,
    weekStart: row.week_start,
    pieces: storyPieces(fillName(text, firstName), stored?.sheet ?? null),
    photo: reportPhoto(
      trainee?.avatar_url ?? null,
      trainee?.processed_avatar_url ?? null,
      process.env.NEXT_PUBLIC_SUPABASE_URL,
    ),
    goals: stored?.sheet.goals ?? [],
    body: stored?.body ?? null,
    drills,
    plan,
    onlineOnly: track !== null && !isInPerson(track),
  };
}

/**
 * The sent report behind a verified token, as its audience reads it, or
 * null. `recordOpen` is false for a link preview, which is not a person
 * reading it.
 */
export async function loadReportPageView(
  db: Db,
  reportId: string,
  audience: ReportAudience,
  today: string,
  { recordOpen: stampOpen = true }: { recordOpen?: boolean } = {},
): Promise<ReportPageView | null> {
  return readView(db, reportId, audience, today, { sentOnly: true, stampOpen });
}

/**
 * The staff preview of a Weekly report, before or after it was sent, built
 * exactly as its reader will get it from the saved text. Never stamps an
 * open. The caller checks that the report is in the staff member's scope
 * first. Null before the audience's text is written.
 */
export async function loadReportPreview(
  db: Db,
  reportId: string,
  audience: ReportAudience,
  today: string,
): Promise<ReportPageView | null> {
  return readView(db, reportId, audience, today, { sentOnly: false, stampOpen: false });
}
