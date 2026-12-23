"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Pencil } from "lucide-react";
import { toast } from "sonner";
import { saveProgramTemplateAction } from "@/features/training-programs/lib/actions/program-templates";
import { templateDays, templateDraft } from "@/features/training-programs/lib/board-state";
import type { ProgramTemplate } from "@/features/training-programs/lib/types";
import type { WorkoutProgram } from "@/features/workouts/lib/types";
import { weekdayOf } from "@/lib/utils/weekly-schedule";
import {
  draftChanges,
  isChanged,
  lastBuiltWeek,
  lengthText,
  placesAsNumbered,
  TEMPLATE_START,
  weekOf,
  type ProgramDraft,
  type ProgramFrame,
} from "@/lib/workouts/program-draft";
import type { SessionTemplateSummary } from "@/types/session-template";
import { useLeaveGuard } from "./LeaveGuard";
import { ProgramDetailsDialog } from "./ProgramDetailsDialog";
import { ProgramEditor, type DayFacts } from "./ProgramEditor";
import { TEMPLATE_KINDS } from "./TemplateKindNav";

/** A new template before its details are typed. */
const BLANK: ProgramFrame = {
  id: null,
  name: "",
  goal: "",
  startsOn: TEMPLATE_START,
  weeks: 4,
  trainingDays: [0, 1, 2],
  weekNotes: [],
  startsFrom: "sections",
};
const MAX_PER_WEEK = 7;

interface ProgramTemplateBoardProps {
  /** Null for a new one, which opens on its details. */
  template: ProgramTemplate | null;
  grids: WorkoutProgram[];
  templates: SessionTemplateSummary[];
}

/** A program template: the trainee's program screen, with numbered workouts in place of days. */
export function ProgramTemplateBoard({ template, grids, templates }: ProgramTemplateBoardProps) {
  const router = useRouter();
  const [draft, setDraft] = useState<ProgramDraft>(() =>
    template ? templateDraft(template) : { frame: BLANK, firstDay: TEMPLATE_START, days: {} },
  );
  const [saved, setSaved] = useState(draft);
  const [date, setDate] = useState(TEMPLATE_START);
  const [details, setDetails] = useState(template === null);
  const [saving, setSaving] = useState(false);

  const frame = draft.frame ?? BLANK;
  const places = placesAsNumbered(draft);
  const changed = isChanged(draftChanges(draft, saved, new Set()));
  const { leave, question } = useLeaveGuard(changed);
  const back = () => router.push(TEMPLATE_KINDS.program.href);

  const factsOf = (day: string): DayFacts => {
    const title = `אימון ${weekdayOf(day) + 1}`;
    return { date: day, title, type: null, byGame: null, team: null, done: false, strip: { head: title, lines: [] } };
  };

  const save = async () => {
    if (places.length === 0) {
      toast.error("אין עדיין אימונים בתבנית");
      return;
    }
    setSaving(true);
    try {
      const result = await saveProgramTemplateAction({
        id: frame.id,
        name: frame.name,
        goal: frame.goal,
        weeks: frame.weeks,
        daysPerWeek: frame.trainingDays.length,
        weekNotes: frame.weekNotes,
        startsFrom: frame.startsFrom,
        days: templateDays(places),
      });
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success("התבנית נשמרה");
      const stored = { ...frame, id: result.id };
      setSaved({ ...draft, frame: stored });
      // An edit made while saving stays, still unsaved.
      setDraft((now) => ({ ...now, frame: now.frame === draft.frame ? stored : now.frame && { ...now.frame, id: result.id } }));
      if (!template) window.history.replaceState(null, "", `/admin/workouts/templates/program/${result.id}`);
    } catch {
      toast.error("שגיאה בשמירת התבנית");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => leave(back)}
        className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground lg:min-h-8"
      >
        <ArrowRight className="size-4" aria-hidden="true" />
        תבניות של תוכניות
      </button>
      <ProgramEditor
        title={frame.name || "תבנית חדשה"}
        about={[frame.goal && `מטרה: ${frame.goal}`, lengthText(frame.weeks, frame.trainingDays.length)].filter(Boolean).join(" · ")}
        acts={[[{ icon: Pencil, label: "פרטי התבנית", run: () => setDetails(true), button: true }]]}
        draft={draft}
        onChange={setDraft}
        date={date}
        onDate={setDate}
        stripDays={(week) => weekOf(draft, week).slice(0, frame.trainingDays.length)}
        factsOf={factsOf}
        typed={false}
        onMoreWorkouts={
          frame.trainingDays.length < MAX_PER_WEEK
            ? () => setDraft((now) => now.frame ? { ...now, frame: { ...now.frame, trainingDays: [...now.frame.trainingDays, now.frame.trainingDays.length] } } : now)
            : null
        }
        own={null}
        grids={grids}
        templates={templates}
        saving={saving}
        changed={changed}
        onSave={() => void save()}
      />
      {question}
      {details && (
        <ProgramDetailsDialog
          frame={frame}
          built={{ weeks: lastBuiltWeek(draft) + 1, perWeek: Math.max(0, ...places.map((place) => place.index + 1)) }}
          dated={false}
          onApply={(next) => {
            setDraft((now) => ({ ...now, frame: next }));
            setDetails(false);
          }}
          // A new template with no details yet is nothing to stay for.
          onClose={() => (frame.name ? setDetails(false) : back())}
        />
      )}
    </div>
  );
}
