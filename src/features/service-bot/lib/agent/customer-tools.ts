/**
 * The tools of a registered customer: a player writing from their login
 * phone, or a parent from the phone their child lists. Each acts only on the
 * trainees behind the conversation's number (identify.ts) and answers with
 * first names, never an id or another phone. Plans are read through the one
 * Plan queue every screen uses; a plan outside Kiryat Ata or paid in Arbox is
 * left to staff.
 */
import "server-only";

import { waitUntil } from "@vercel/functions";
import { onlinePaymentsOpen } from "@/lib/payments/online-payments";
import { queueTail } from "@/lib/plans/plan-queue";
import { checkRateLimit } from "@/lib/rate-limit";
import { BOOKING_WINDOW_DAYS, WEEKLY_CAP, WEEKLY_CAP_KINDS, bookingClosed } from "@/lib/schedule/booking-rules";
import { hebrewWeekday } from "@/lib/utils/date";
import { israelMinutesOfDay } from "@/lib/utils/israel-time";
import { groupBy } from "@/lib/utils/collections";
import { addDays, shortDate } from "@/lib/utils/iso-date";
import { israelToday } from "@/lib/utils/tasks";
import { PLAN_STATUS_LABELS_HE } from "@/types/plans";
import { materializeBookableSlots } from "@/features/booking/lib/materialize";
import { loadBookableSlots } from "@/features/booking/lib/queries";
import { loadPlanQueues, type PlanQueueView } from "@/features/plans/lib/queries";
import { buildRenewalUrl, buildTraineePurchaseUrl } from "@/features/plans/lib/renewal-link";
import { pickPerson, trainsAt, type PersonBehind } from "../identify";
import type { ToolCall } from "./tools-schema";
import { branchIdOf, ok, refused, siteUrl, type BotContext, type ToolResult } from "./tool-result";

/** The trainee's booking page. */
const BOOKING_PATH = "/dashboard/schedule";

const dayLabel = (date: string) => `${hebrewWeekday(date)} ${shortDate(date)}`;

const staffPlan = (name: string) =>
  refused(`המנוי של ${name} מנוהל אצל הצוות ולא באתר, ואין לך גישה אליו. העבר לצוות (hand_off).`);

/** A plan whose numbers live in Arbox: the one shown or any ahead of today. */
const arboxPaid = (view: PlanQueueView) => view.plan.paidInArbox || view.queue.ahead.some((entry) => entry.plan.paidInArbox);

const kiryatAtaId = (context: BotContext) => branchIdOf(context.catalog, "kiryat_ata");

/** The one person the call means, at Kiryat Ata, or why not. */
function kiryatAtaPerson(context: BotContext, player: string | null): PersonBehind | ToolResult {
  const pick = pickPerson(context.people, player);
  if (typeof pick === "string") return refused(pick);
  return trainsAt(pick, kiryatAtaId(context)) ? pick : staffPlan(pick.firstName);
}

const isRefusal = (value: PersonBehind | ToolResult): value is ToolResult => "isError" in value;

/** The Kiryat Ata branch id, when someone on the number trains there; else why not. */
function kiryatAtaBranch(context: BotContext): string | ToolResult {
  const branchId = kiryatAtaId(context);
  if (!branchId || !context.people.some((person) => trainsAt(person, branchId))) {
    return refused("קביעת אימונים באתר היא לשחקני קריית אתא בלבד. בסניף אחר הקביעה דרך הצוות.");
  }
  return branchId;
}

async function planOf(context: BotContext, person: PersonBehind): Promise<PlanQueueView | null> {
  const queues = await loadPlanQueues(context.db, [person.profileId], israelToday(), { onError: "throw" });
  return queues.get(person.profileId) ?? null;
}

async function getMyPlan(context: BotContext, player: string | null): Promise<ToolResult> {
  const person = kiryatAtaPerson(context, player);
  if (isRefusal(person)) return person;
  const view = await planOf(context, person);
  if (!view) return ok({ player: person.firstName, has_plan: false });
  const { queue } = view;
  if (arboxPaid(view)) return staffPlan(person.firstName);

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
  const branchId = kiryatAtaBranch(context);
  if (typeof branchId !== "string") return branchId;
  const today = israelToday();
  const now = { date: today, minutes: israelMinutesOfDay(new Date()) };
  // As the booking page does: the days the nightly job has not projected yet.
  const projected = await materializeBookableSlots(context.db, branchId, today);
  if (projected.error) console.error("[service bot] materialize slots:", projected.error);
  const slots = await loadBookableSlots(context.db, branchId, today, addDays(today, BOOKING_WINDOW_DAYS), { onError: "throw" });
  const open = slots.filter((slot) => slot.max_trainees > slot.seatsTaken && !bookingClosed(slot.schedule_date, slot.start_time, now));
  // Slots come in date and time order; each hour as "17:00 (3)", the places left in brackets.
  const days = [...groupBy(open, (slot) => slot.schedule_date)].map(([date, daySlots]) => ({
    day: dayLabel(date),
    hours: daySlots.map((slot) => `${slot.start_time.slice(0, 5)} (${slot.max_trainees - slot.seatsTaken})`),
  }));
  return ok({ today: dayLabel(today), days });
}

function sendBookingLink(context: BotContext): ToolResult {
  const branchId = kiryatAtaBranch(context);
  if (typeof branchId !== "string") return branchId;
  return ok({ added: true }, `${siteUrl()}${BOOKING_PATH}`);
}

async function sendRenewalLink(context: BotContext, player: string | null): Promise<ToolResult> {
  const person = kiryatAtaPerson(context, player);
  if (isRefusal(person)) return person;
  if (person.relation !== "child") {
    return refused("קישור קנייה נשלח רק להורה, ממספר ההורה. השחקן יכול לבקש מההורה בכפתור \"בקשה מההורה\" באפליקציה.");
  }
  // canAskParentToBuy()'s rule, from the catalog the turn read: payments open and Kiryat Ata sells.
  const kiryatAta = kiryatAtaId(context);
  const selling = onlinePaymentsOpen() && kiryatAta !== null && (context.catalog.catalogs.get(kiryatAta)?.length ?? 0) > 0;
  if (!selling) return refused(`קנייה באתר לא זמינה כרגע עבור ${person.firstName}. העבר לצוות (hand_off).`);
  const view = await planOf(context, person);
  // A queue that ends on an Arbox purchase renews in Arbox, as the reminders leave it (dueReminder).
  if (view && queueTail(view.queue)?.plan.paidInArbox) return staffPlan(person.firstName);
  // Last, so a refused call spends nothing: the same three a day per trainee as the app's "בקשה מההורה".
  const limit = await checkRateLimit(`purchase-request:${person.profileId}`, "purchase_request");
  waitUntil(limit.pending);
  if (limit.rateLimited) return refused("כבר נשלחו היום קישורי קנייה לשחקן הזה. אפשר לנסות שוב מחר, או להעביר לצוות.");
  // A renewal names the Plan (its product preselected); with none, the link is bound to the trainee.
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
