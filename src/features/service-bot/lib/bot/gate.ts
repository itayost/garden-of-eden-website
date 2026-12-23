/**
 * Whether the service bot may answer a conversation. Pure.
 *
 * The bot stays silent while staff handle the conversation, while the
 * global switch or the switch of any of the conversation's active branches
 * is turned off (a missing switch row is on: the bot answers until an Admin
 * turns it off), and, while WHATSAPP_BOT_TEST_PHONES is set,
 * for every number not on that list. A silent bot leaves the customer's
 * message waiting for staff, as the database already marks it.
 *
 * It also stays silent for a day after staff took part in the conversation
 * (heldForStaff), whether or not they marked it handled: a customer who
 * answers staff, or sends the photo staff asked for, keeps talking to staff,
 * and the bot never sends its handoff text a second time.
 */
import { normalizeLeadPhone } from "@/lib/validations/leads";
import type { ConversationMode } from "../inbox-rules";

export interface BotSwitch {
  /** null for the global switch. */
  readonly branchId: string | null;
  readonly enabled: boolean;
}

/** A switch as the Admins' card shows it. */
export interface BotSwitchRow extends BotSwitch {
  readonly label: string;
}

/** The global switch, then each branch's, as stored (a missing row is on). */
export function switchRows(
  switches: readonly BotSwitch[],
  branches: readonly { id: string; name: string }[],
): BotSwitchRow[] {
  return [
    { branchId: null, label: "כל הבוט", enabled: switchOn(switches, null) },
    ...branches.map((branch) => ({ branchId: branch.id, label: branch.name, enabled: switchOn(switches, branch.id) })),
  ];
}

/** What stops the bot, for the Admins' screen; tone danger when it answers nobody. */
export interface BotStop {
  readonly tone: "danger" | "attention";
  readonly title: string;
  readonly detail: string;
}

export interface BotStatus {
  readonly line: string;
  readonly stops: readonly BotStop[];
}

/** The bot in one line, and only what stops it, wholly or in part. */
export function botStatus(
  rows: readonly BotSwitchRow[],
  { keyMissing, testOnly }: { keyMissing: boolean; testOnly: boolean },
): BotStatus {
  if (keyMissing) {
    return {
      line: "הבוט לא עונה",
      stops: [{ tone: "danger", title: "הבוט לא עונה לאף אחד:", detail: "חסר מפתח החיבור (ANTHROPIC_API_KEY)." }],
    };
  }
  if (rows.some((row) => row.branchId === null && !row.enabled)) {
    return {
      line: "הבוט כבוי",
      stops: [{ tone: "attention", title: "הבוט כבוי.", detail: "כל ההודעות מחכות לצוות." }],
    };
  }
  const off = rows.filter((row) => !row.enabled).map((row) => row.label);
  const stops: BotStop[] = [
    ...(off.length > 0
      ? [
          {
            tone: "attention" as const,
            title: `הבוט כבוי ${off.length === 1 ? "בסניף" : "בסניפים"} ${off.join(", ")}.`,
            detail: "ההודעות משם מחכות לצוות.",
          },
        ]
      : []),
    ...(testOnly
      ? [{ tone: "attention" as const, title: "מצב בדיקה:", detail: "הבוט עונה רק למספרים שברשימת הבדיקה." }]
      : []),
  ];
  const line = testOnly ? "הבוט במצב בדיקה" : off.length > 0 ? "הבוט עונה בחלק מהסניפים" : "הבוט עונה בכל הסניפים";
  return { line, stops };
}

type BotSilence = "staff_mode" | "switched_off" | "not_test_phone";

/** On unless an Admin turned it off: a missing row is on. */
function switchOn(switches: readonly BotSwitch[], branchId: string | null): boolean {
  return !switches.some((row) => row.branchId === branchId && !row.enabled);
}

/**
 * The numbers the bot may answer while it is being tried, as WhatsApp ids
 * (972XXXXXXXXX), or null when the list is unset and the bot answers
 * everyone its switches allow. A list with no valid number answers nobody.
 */
export function testPhonesFrom(raw: string | undefined): ReadonlySet<string> | null {
  const typed = (raw ?? "").split(/[\s,]+/).filter((part) => part !== "");
  if (typed.length === 0) return null;
  return new Set(typed.flatMap((part) => normalizeLeadPhone(part) ?? []));
}

export interface GateInput {
  readonly mode: ConversationMode;
  readonly phone: string;
  /** The conversation's branches: the trainees' behind the number, else the stored one. */
  readonly branchIds: readonly string[];
  /** Only an active branch has a switch; an inactive one behind the number is not checked. */
  readonly activeBranchIds: readonly string[];
  readonly switches: readonly BotSwitch[];
  readonly testPhones: ReadonlySet<string> | null;
}

/** Why the bot stays silent, or null when it may answer. */
export function botSilence(input: GateInput): BotSilence | null {
  if (input.mode === "staff") return "staff_mode";
  if (!switchOn(input.switches, null)) return "switched_off";
  const switchable = input.branchIds.filter((branchId) => input.activeBranchIds.includes(branchId));
  if (!switchable.every((branchId) => switchOn(input.switches, branchId))) return "switched_off";
  if (input.testPhones && !input.testPhones.has(input.phone)) return "not_test_phone";
  return null;
}

/**
 * How long a conversation stays with staff after their last message there or
 * the bot's last handoff, "טופל" or not: the same day the bot reads back.
 */
export const STAFF_HOLD_HOURS = 24;

export interface StaffHoldInput {
  /** The newest staff message in the conversation, null with none. */
  readonly lastStaffMessageAt: string | null;
  /** The newest handoff the bot opened in it, null with none. */
  readonly lastHandoffAt: string | null;
  readonly now: Date;
}

/** Whether staff took part in the conversation within STAFF_HOLD_HOURS, so the bot stays silent. */
export function heldForStaff(input: StaffHoldInput): boolean {
  const since = input.now.getTime() - STAFF_HOLD_HOURS * 60 * 60 * 1000;
  return [input.lastStaffMessageAt, input.lastHandoffAt].some((at) => {
    const time = at === null ? Number.NaN : Date.parse(at);
    return Number.isFinite(time) && time > since;
  });
}
