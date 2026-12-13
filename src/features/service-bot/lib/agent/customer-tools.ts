/**
 * The tools of a registered customer: a player writing from their login
 * phone, or a parent from the phone their child lists. Each acts only on the
 * trainees behind the conversation's number (identify.ts) and answers with
 * first names, never an id or another phone. Plans are read through the one
 * Plan queue every screen uses; a Haifa or Arbox-paid plan is left to staff.
 */
import "server-only";

import { checkRateLimit } from "@/lib/rate-limit";
import { BOOKING_WINDOW_DAYS, WEEKLY_CAP, WEEKLY_CAP_KINDS, bookingClosed } from "@/lib/schedule/booking-rules";
import { hebrewWeekday } from "@/lib/utils/date";
import { israelMinutesOfDay } from "@/lib/utils/israel-time";
import { addDays, shortDate } from "@/lib/utils/iso-date";
import { israelToday } from "@/lib/utils/tasks";
import { PLAN_STATUS_LABELS_HE } from "@/types/plans";
import { loadBookableSlots } from "@/features/booking/lib/queries";
import { canAskParentToBuy } from "@/features/plans/lib/can-ask-parent";
import { loadPlanQueues, type PlanQueueView } from "@/features/plans/lib/queries";
import { buildRenewalUrl, buildTraineePurchaseUrl } from "@/features/plans/lib/renewal-link";
import { pickPerson, trainsAt, type PersonBehind } from "../identify";
import type { ToolCall } from "./tools-schema";
import { branchIdOf, ok, refused, siteUrl, type BotContext, type ToolResult } from "./tool-result";

/** Open hours listed at most; the model names a few of them. */
const MAX_SLOTS = 30;

/** The trainee's booking page. */
const BOOKING_PATH = "/dashboard/schedule";

const dayLabel = (date: string) => `${hebrewWeekday(date)} ${shortDate(date)}`;

const staffPlan = (name: string) =>
  refused(`המנוי של ${name} מנוהל אצל הצוות (בחיפה או ב-Arbox), ואין לך גישה אליו. העבר לצוות (hand_off).`);

/** The one person the call means, at Kiryat Ata, or why not. */
function kiryatAtaPerson(context: BotContext, player: string | null): { person: PersonBehind } | ToolResult {
  const pick = pickPerson(context.people, player);
  if ("refusal" in pick) return refused(pick.refusal);
  return trainsAt(pick.person, branchIdOf(context.catalog, "kiryat_ata")) ? pick : staffPlan(pick.person.firstName);
}

/** The Kiryat Ata branch, when someone on the number trains there; else why not. */
function kiryatAtaBranch(context: BotContext): { branchId: string } | ToolResult {
  if (context.people.length === 0) return refused("המספר הזה לא רשום אצלנו כשחקן או כהורה.");
  const branchId = branchIdOf(context.catalog, "kiryat_ata");
  if (!branchId || !context.people.some((person) => trainsAt(person, branchId))) {
    return refused("קביעת אימונים באתר היא לשחקני קריית אתא בלבד. בסניף אחר הקביעה דרך הצוות.");
  }
  return { branchId };
}

async function planOf(context: BotContext, person: PersonBehind): Promise<PlanQueueView | null> {
  const queues = await loadPlanQueues(context.db, [person.profileId], israelToday(), { onError: "throw" });
  return queues.get(person.profileId) ?? null;
}

async function getMyPlan(context: BotContext, player: string | null): Promise<ToolResult> {
  const found = kiryatAtaPerson(context, player);
  if (!("person" in found)) return found;
  const { person } = found;
  const view = await planOf(context, person);
  if (!view) return ok({ player: person.firstName, has_plan: false });
  const { queue } = view;
  if (view.plan.paidInArbox || queue.ahead.some((entry) => entry.plan.paidInArbox)) return staffPlan(person.firstName);

  const running = queue.current?.plan.kind ?? null;
  const frozen = queue.frozen;
  return ok({
    player: person.firstName,
    has_plan: true,
    plan: view.product.name_he,
    state: PLAN_STATUS_LABELS_HE[view.status],
    sessions_left: view.sessionsLeft,
    last_day: dayLabel(view.endsOn),
    bookings_ahead: queue.ahead.reduce((sum, entry) => sum + entry.booked, 0),
    weekly_limit: running && WEEKLY_CAP_KINDS.includes(running) ? WEEKLY_CAP : null,
    queued: queue.queued.map((entry) => ({ plan: entry.plan.product?.name_he ?? "מסלול", starts: dayLabel(entry.startsOn) })),
    frozen: frozen
      ? { since: dayLabel(frozen.startsOn), until: frozen.endsOn ? dayLabel(frozen.endsOn) : "עד שהצוות יסיים את ההקפאה" }
      : null,
  });
}

async function getOpenSlots(context: BotContext): Promise<ToolResult> {
  const branch = kiryatAtaBranch(context);
  if (!("branchId" in branch)) return branch;
  const today = israelToday();
  const now = { date: today, minutes: israelMinutesOfDay(new Date()) };
  const slots = await loadBookableSlots(context.db, branch.branchId, today, addDays(today, BOOKING_WINDOW_DAYS), "throw");
  const open = slots
    .filter((slot) => slot.max_trainees > slot.seatsTaken && !bookingClosed(slot.schedule_date, slot.start_time, now))
    .slice(0, MAX_SLOTS)
    .map((slot) => ({
      day: dayLabel(slot.schedule_date),
      time: slot.start_time.slice(0, 5),
      places_left: slot.max_trainees - slot.seatsTaken,
      focus: slot.focus_he,
    }));
  return ok({ open, booking: "השחקן קובע בעצמו בדף האימונים באתר (send_booking_link)." });
}

function sendBookingLink(context: BotContext): ToolResult {
  const branch = kiryatAtaBranch(context);
  if (!("branchId" in branch)) return branch;
  return ok({ added: true }, `${siteUrl()}${BOOKING_PATH}`);
}

async function sendRenewalLink(context: BotContext, player: string | null): Promise<ToolResult> {
  const found = kiryatAtaPerson(context, player);
  if (!("person" in found)) return found;
  const { person } = found;
  if (person.relation !== "child") {
    return refused("קישור קנייה נשלח רק להורה, ממספר ההורה. השחקן יכול לבקש מההורה בכפתור \"בקשה מההורה\" באפליקציה.");
  }
  if (!(await canAskParentToBuy(context.db, person.profileId, person.branchIds))) {
    return refused(`קנייה באתר לא זמינה כרגע עבור ${person.firstName}. העבר לצוות (hand_off).`);
  }
  // The same three a day per trainee as the app's "בקשה מההורה".
  const limit = await checkRateLimit(`purchase-request:${person.profileId}`, "purchase_request");
  if (limit.rateLimited) return refused("כבר נשלחו היום קישורי קנייה לשחקן הזה. אפשר לנסות שוב מחר, או להעביר לצוות.");
  // A renewal names the Plan (its product preselected); with none, the link is bound to the trainee.
  const view = await planOf(context, person);
  return ok(
    { added: true, kind: view ? "renewal" : "purchase" },
    view ? buildRenewalUrl(view.plan.id) : buildTraineePurchaseUrl(person.profileId),
  );
}

type CustomerCall = Extract<ToolCall, { name: "get_my_plan" | "get_open_slots" | "send_booking_link" | "send_renewal_link" }>;

export async function runCustomerTool(context: BotContext, call: CustomerCall): Promise<ToolResult> {
  if (call.name === "get_my_plan") return getMyPlan(context, call.player);
  if (call.name === "get_open_slots") return getOpenSlots(context);
  if (call.name === "send_booking_link") return sendBookingLink(context);
  return sendRenewalLink(context, call.player);
}
