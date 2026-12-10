"use client";

import { Plus, Trash2 } from "lucide-react";
import { WEEK_ACTIVITY_OPTIONS, WEEK_DAYS_HE } from "../../../../content/online-intake";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { INTAKE_LIMITS } from "../lib/answers";
import type { AnswerValue, InjuryRow, IntakeQuestion, RateRow, WeekDay } from "../lib/types";

type Change = (value: AnswerValue | undefined) => void;

const EMPTY_WEEK: WeekDay[] = WEEK_DAYS_HE.map(() => ({ what: "", minutes: null, intensity: null }));

const numberOrNull = (text: string, min: number, max: number): number | null => {
  const n = Number(text);
  return text.trim() === "" || !Number.isFinite(n) ? null : Math.min(max, Math.max(min, Math.round(n)));
};

/** The team's usual week (question 5): one row a day, Sunday first. */
export function WeekTable({ value, onChange }: { value: WeekDay[] | undefined; onChange: Change }) {
  const days = value ?? EMPTY_WEEK;
  const setDay = (index: number, patch: Partial<WeekDay>) =>
    onChange(days.map((day, i) => (i === index ? { ...day, ...patch } : day)));
  return (
    <div className="space-y-2">
      {WEEK_DAYS_HE.map((name, i) => (
        <div key={name} className="grid grid-cols-[3.5rem_1fr] items-center gap-2 rounded-xl border p-2 sm:grid-cols-[3.5rem_1fr_6rem_6rem]">
          <span className="text-sm font-semibold">{name}</span>
          <select
            aria-label={`מה יש ביום ${name}`}
            className="h-10 rounded-md border bg-background px-2 text-sm"
            value={days[i].what}
            onChange={(e) => setDay(i, { what: e.target.value })}
          >
            <option value="">לא מילאתי</option>
            {WEEK_ACTIVITY_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <Input
            aria-label={`כמה דקות ביום ${name}`}
            inputMode="numeric"
            dir="ltr"
            placeholder="דקות"
            value={days[i].minutes ?? ""}
            onChange={(e) => setDay(i, { minutes: numberOrNull(e.target.value, 0, 600) })}
          />
          <Input
            aria-label={`עצימות ביום ${name}, 1 עד 10`}
            inputMode="numeric"
            dir="ltr"
            placeholder="עצימות 1-10"
            value={days[i].intensity ?? ""}
            onChange={(e) => setDay(i, { intensity: numberOrNull(e.target.value, 1, 10) })}
          />
        </div>
      ))}
    </div>
  );
}

const INJURY_FIELDS: readonly (readonly [keyof InjuryRow, string])[] = [
  ["what", "מה קרה (קרע בירך אחורית, נקע בקרסול...)"],
  ["side", "צד"],
  ["when", "מתי"],
  ["timeOut", "כמה זמן היית בחוץ"],
  ["treatment", "ניתוח או טיפול רגיל"],
  ["fullyBack", "חזרת לגמרי?"],
];

const EMPTY_INJURY: InjuryRow = { what: "", side: "", when: "", timeOut: "", treatment: "", fullyBack: "" };

/** Injuries of the last 3 years (question 9): add a card per injury. */
export function InjuryRows({ value, onChange }: { value: InjuryRow[]; onChange: Change }) {
  const setRow = (index: number, patch: Partial<InjuryRow>) =>
    onChange(value.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  return (
    <div className="space-y-3">
      {value.map((row, i) => (
        <div key={i} className="space-y-2 rounded-xl border p-3">
          {INJURY_FIELDS.map(([field, label]) => (
            <Input
              key={field}
              aria-label={label}
              placeholder={label}
              maxLength={INTAKE_LIMITS.text}
              value={row[field]}
              onChange={(e) => setRow(i, { [field]: e.target.value })}
            />
          ))}
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(value.filter((_, j) => j !== i))}>
            <Trash2 className="me-1 h-4 w-4" />
            הסר
          </Button>
        </div>
      ))}
      {value.length < INTAKE_LIMITS.injuries && (
        <Button type="button" variant="outline" size="sm" onClick={() => onChange([...value, EMPTY_INJURY])}>
          <Plus className="me-1 h-4 w-4" />
          {value.length === 0 ? "הוסף פציעה" : "הוסף עוד פציעה"}
        </Button>
      )}
      {value.length === 0 && <p className="text-sm text-muted-foreground">לא היו פציעות כאלה? אפשר להמשיך.</p>}
    </div>
  );
}

/** Pick the goals in order (question 12): a tap adds the next number, a second tap removes it. */
export function RankPicker({
  question,
  value,
  onChange,
}: {
  question: Extract<IntakeQuestion, { kind: "rank" }>;
  value: string[];
  onChange: Change;
}) {
  const toggle = (option: string) =>
    onChange(
      value.includes(option) ? value.filter((v) => v !== option) : value.length < question.picks ? [...value, option] : value,
    );
  return (
    <div className="flex flex-col gap-2">
      {question.options.map((o) => {
        const rank = value.indexOf(o.value) + 1;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={rank > 0}
            onClick={() => toggle(o.value)}
            className={`flex min-h-11 items-center gap-3 rounded-xl border px-3 text-start text-sm ${rank > 0 ? "border-forest bg-forest/5" : ""}`}
          >
            <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border text-sm font-bold ${rank > 0 ? "border-forest bg-forest text-gold-light" : ""}`}>
              {rank > 0 ? rank : ""}
            </span>
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Self-rating (question 13): a score per quality and an optional note. */
export function RateTable({
  question,
  value,
  onChange,
}: {
  question: Extract<IntakeQuestion, { kind: "rate" }>;
  value: Record<string, RateRow>;
  onChange: Change;
}) {
  const setRow = (row: string, patch: Partial<RateRow>) =>
    onChange({ ...value, [row]: { ...(value[row] ?? { score: null, note: "" }), ...patch } });
  return (
    <div className="space-y-2">
      {question.rows.map((row) => (
        <div key={row.value} className="grid grid-cols-[1fr_5rem] items-center gap-2 rounded-xl border p-2 sm:grid-cols-[1fr_5rem_1fr]">
          <span className="text-sm">{row.label}</span>
          <Input
            aria-label={`ציון: ${row.label}`}
            inputMode="numeric"
            dir="ltr"
            placeholder={`${question.min}-${question.max}`}
            value={value[row.value]?.score ?? ""}
            onChange={(e) => setRow(row.value, { score: numberOrNull(e.target.value, question.min, question.max) })}
          />
          <Input
            aria-label={`הערה: ${row.label}`}
            className="col-span-2 sm:col-span-1"
            placeholder="הערה (לא חובה)"
            maxLength={INTAKE_LIMITS.rateNote}
            value={value[row.value]?.note ?? ""}
            onChange={(e) => setRow(row.value, { note: e.target.value })}
          />
        </div>
      ))}
    </div>
  );
}
