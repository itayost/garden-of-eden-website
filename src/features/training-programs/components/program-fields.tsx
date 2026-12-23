import { useId } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { WEEKDAY_LETTERS } from "@/lib/utils/weekly-schedule";
import { MAX_PROGRAM_GOAL, MAX_PROGRAM_NAME, MAX_PROGRAM_WEEKS, READY_SECTIONS, type ProgramStart } from "@/lib/workouts/program-draft";
import { WEEK_DAYS_HE } from "../../../../content/online-intake";

const BOX = "h-11 rounded-xl";

interface FieldProps {
  value: string;
  onChange: (value: string) => void;
}

function Labelled({ label, className, children }: { label: string; className?: string; children: (id: string) => React.ReactNode }) {
  const id = useId();
  return (
    <div className={cn("min-w-0 space-y-1.5", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children(id)}
    </div>
  );
}

export const NameField = ({ label, value, onChange }: FieldProps & { label: string }) => (
  <Labelled label={label}>
    {(id) => (
      <Input id={id} value={value} maxLength={MAX_PROGRAM_NAME} placeholder="למשל: בניית כוח" onChange={(event) => onChange(event.target.value)} className={BOX} />
    )}
  </Labelled>
);

export const GoalField = ({ value, onChange }: FieldProps) => (
  <Labelled label="מטרה (לא חובה)">
    {(id) => (
      <Input id={id} value={value} maxLength={MAX_PROGRAM_GOAL} placeholder="למשל: כוח מתפרץ" onChange={(event) => onChange(event.target.value)} className={BOX} />
    )}
  </Labelled>
);

export const StartField = ({ value, onChange }: FieldProps) => (
  <Labelled label="מתחילים ב">
    {(id) => <Input id={id} type="date" value={value} onChange={(event) => onChange(event.target.value)} className={cn(BOX, "bg-card")} />}
  </Labelled>
);

export const WeeksField = ({ value, onChange }: FieldProps) => (
  <Labelled label="כמה שבועות">
    {(id) => (
      <Input
        id={id}
        type="number"
        inputMode="numeric"
        min={1}
        max={MAX_PROGRAM_WEEKS}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={cn(BOX, "text-center")}
      />
    )}
  </Labelled>
);

/** How many workouts a week of a template has; which days they fall on is chosen when it is given to a player. */
export function PerWeekField({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <div role="group" aria-label="אימונים בשבוע" className="space-y-1.5">
      <p aria-hidden="true" className="text-sm font-medium leading-none">
        אימונים בשבוע
      </p>
      <div className="grid grid-cols-7 gap-1.5">
        {WEEKDAY_LETTERS.map((letter, index) => (
          <button
            key={letter}
            type="button"
            aria-pressed={index + 1 === value}
            onClick={() => onChange(index + 1)}
            className={cn("h-11 min-w-0 rounded-xl text-sm tabular-nums", PICK, index + 1 === value ? PICKED : UNPICKED)}
          >
            {index + 1}
          </button>
        ))}
      </div>
    </div>
  );
}

const PICKED = "bg-chip font-bold ring-2 ring-forest";
const UNPICKED = "bg-card ring-1 ring-forest/15 hover:bg-chip/50";
const PICK = "outline-none ring-inset transition-colors focus-visible:ring-[3px] focus-visible:ring-ring";

/** The weekdays trained on; tapping one adds it or takes it off. */
export function DaysField({ value, onChange, hint }: { value: readonly number[]; onChange: (days: number[]) => void; hint?: string | null }) {
  return (
    <div role="group" aria-label="ימי אימון" className="space-y-1.5">
      <p aria-hidden="true" className="text-sm font-medium leading-none">
        ימי אימון
      </p>
      <div className="grid grid-cols-7 gap-1.5">
        {WEEKDAY_LETTERS.map((letter, day) => {
          const picked = value.includes(day);
          return (
            <button
              key={letter}
              type="button"
              aria-pressed={picked}
              aria-label={`יום ${WEEK_DAYS_HE[day]}`}
              onClick={() => onChange(picked ? value.filter((other) => other !== day) : [...value, day].sort((a, b) => a - b))}
              className={cn("h-11 min-w-0 rounded-xl text-sm", PICK, picked ? PICKED : UNPICKED)}
            >
              {letter}
            </button>
          );
        })}
      </div>
      {hint && <p className="text-[13px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

export type StartChoice = ProgramStart | "template";

const STARTS: Record<StartChoice, { label: string; about: string }> = {
  sections: { label: "מקטעים מוכנים", about: READY_SECTIONS.join(", ") },
  template: { label: "תבנית של תוכנית", about: "בוחרים מהתבניות השמורות" },
  blank: { label: "דף ריק", about: "מוסיפים בלוקים לבד" },
};

/** What an empty training day opens with. */
export function StartsFromField({
  value,
  choices,
  onChange,
  children,
}: {
  value: StartChoice;
  choices: readonly StartChoice[];
  onChange: (value: StartChoice) => void;
  /** Under the picked one: which template. */
  children?: React.ReactNode;
}) {
  return (
    <div role="group" aria-label="מתחילים מ" className="space-y-1.5">
      <p aria-hidden="true" className="text-sm font-medium leading-none">
        מתחילים מ
      </p>
      <div className="space-y-2">
        {choices.map((key) => (
          <div key={key} className="space-y-2">
            <button
              type="button"
              aria-pressed={key === value}
              onClick={() => onChange(key)}
              className={cn("block min-h-14 w-full rounded-xl px-3.5 py-2 text-start", PICK, key === value ? PICKED : UNPICKED)}
            >
              <span className="block text-sm font-bold">{STARTS[key].label}</span>
              <span className="block text-[13px] font-normal text-muted-foreground">{STARTS[key].about}</span>
            </button>
            {key === value && key === "template" && children}
          </div>
        ))}
      </div>
    </div>
  );
}

/** "How many weeks" as typed, or null while it is no whole number in range. */
export function weeksOf(text: string): number | null {
  const weeks = Number(text);
  return Number.isInteger(weeks) && weeks >= 1 && weeks <= MAX_PROGRAM_WEEKS ? weeks : null;
}
