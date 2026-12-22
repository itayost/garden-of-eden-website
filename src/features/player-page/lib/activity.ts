import { APP_ACCESS_LABELS } from "@/lib/access/access-status";
import { parseAccessOverride } from "@/lib/access/course-access";
import { GENDER_LABELS, parseGender } from "@/lib/profile/gender";
import { shortDateYear } from "@/lib/utils/iso-date";
import { israelClock, israelDateStr } from "@/lib/utils/israel-time";
import { formatPhoneToLocal } from "@/lib/validations/common";
import {
  ACTIVITY_ACTION_LABELS_HE,
  FIELD_LABELS_HE,
  ROLE_LABELS_HE,
  type ActivityAction,
} from "@/types/activity-log";
import { AGE_GROUPS } from "@/types/assessment";
import { POSITION_LABELS_HE, type PlayerPosition } from "@/types/player-stats";
import { shekels, type PaymentRow } from "./plan-records";

/** A row of activity_logs as the history reads it. */
export interface ActivityLogEntry {
  id: string;
  action: string;
  changes: unknown;
  metadata: unknown;
  created_at: string;
  /** Who did it, when known. */
  by: string | null;
}

export interface ActivityLine {
  label: string;
  /** Null when nothing was there before. */
  before: string | null;
  after: string;
}

export interface ActivityItem {
  id: string;
  title: string;
  /** Only an account that was switched off or deleted. */
  danger: boolean;
  lines: ActivityLine[];
  /** One more thing about it, such as the Plan that was registered. */
  detail: string | null;
  /** The Israel day and clock. */
  day: string;
  time: string;
  by: string | null;
}

const DANGER: ReadonlySet<string> = new Set(["user_deactivated", "user_deleted"]);

/** Changes the action's own name already tells. */
const SAID_BY_TITLE: Readonly<Record<string, string>> = {
  user_activated: "is_active",
  user_deactivated: "is_active",
  online_intake_doctor_cleared: "doctor_cleared_at",
};

/** What an empty value of a field means, where it means something. */
const EMPTY_VALUES: Readonly<Record<string, string>> = {
  access_override: "לפי Arbox",
  age_group_override: "לפי גיל",
};

interface Change {
  field: string;
  before: unknown;
  after: unknown;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** The stored changes; an access change from before 2026-12-22 is `{ access_override }`, with no old value. */
function changesOf(changes: unknown): Change[] {
  if (Array.isArray(changes)) {
    return changes.filter(isRecord).map((c) => ({ field: String(c.field), before: c.old_value, after: c.new_value }));
  }
  if (isRecord(changes) && "access_override" in changes) {
    return [{ field: "access_override", before: undefined, after: changes.access_override }];
  }
  return [];
}

const isDay = (value: string) => /^\d{4}-\d{2}-\d{2}/.test(value);

/** A stored value in words; null when there is none. */
function valueText(field: string, value: unknown): string | null {
  if (value === undefined) return null;
  if (value === null || value === "") return EMPTY_VALUES[field] ?? null;
  const text = String(value);
  switch (field) {
    case "role":
      return ROLE_LABELS_HE[text] ?? text;
    case "position":
      return POSITION_LABELS_HE[text as PlayerPosition] ?? text;
    case "gender": {
      const gender = parseGender(value);
      return gender ? GENDER_LABELS[gender] : text;
    }
    case "is_active":
      return value === true ? "פעיל" : "כבוי";
    case "plays_up":
      return value === true ? "כן" : "לא";
    case "phone":
    case "guardian_phone":
      return formatPhoneToLocal(text);
    case "age_group_override":
      return AGE_GROUPS.find((group) => group.id === text)?.label ?? text;
    case "access_override": {
      const tier = parseAccessOverride(text);
      return tier ? APP_ACCESS_LABELS[tier] : text;
    }
    case "birthdate":
    case "course_access_until":
      return isDay(text) ? shortDateYear(text.slice(0, 10)) : text;
    default:
      return text;
  }
}

/** "כרטיסיית 10 אימונים, ₪1,100 בביט". */
function planDetail(payment: PaymentRow): string {
  if (payment.discount?.free || payment.amountIls === 0) return `${payment.planName}, ${payment.how}`;
  const how = `${/^[A-Za-z]/.test(payment.how) ? "ב-" : "ב"}${payment.how}`;
  return `${payment.planName}, ${payment.amountIls === null ? how : `${shekels(payment.amountIls)} ${how}`}`;
}

function detailOf(entry: ActivityLogEntry, payments: ReadonlyMap<string, PaymentRow>): string | null {
  if (entry.action !== "plan_granted" || !isRecord(entry.metadata)) return null;
  const payment = payments.get(String(entry.metadata.orderId));
  return payment ? planDetail(payment) : null;
}

/** A history row in words. `payments` are the trainee's, by order id. */
export function activityItem(entry: ActivityLogEntry, payments: ReadonlyMap<string, PaymentRow>): ActivityItem {
  return {
    id: entry.id,
    title: ACTIVITY_ACTION_LABELS_HE[entry.action as ActivityAction] ?? "פעולה אחרת",
    danger: DANGER.has(entry.action),
    lines: changesOf(entry.changes)
      .filter((change) => SAID_BY_TITLE[entry.action] !== change.field)
      .map((change) => ({
        label: FIELD_LABELS_HE[change.field] ?? change.field,
        before: valueText(change.field, change.before),
        after: valueText(change.field, change.after) ?? "ריק",
      })),
    detail: detailOf(entry, payments),
    day: israelDateStr(entry.created_at),
    time: israelClock(entry.created_at),
    by: entry.by,
  };
}

/** The first page as the server last sent it over what was loaded since, each row once, newest first. */
export function mergeActivity(first: readonly ActivityItem[], loaded: readonly ActivityItem[]): ActivityItem[] {
  const known = new Set(first.map((item) => item.id));
  return [...first, ...loaded.filter((item) => !known.has(item.id))];
}
