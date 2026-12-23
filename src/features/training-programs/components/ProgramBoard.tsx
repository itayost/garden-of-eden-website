"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, BookmarkPlus, CalendarRange, ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { DeleteConfirmDialog } from "@/components/admin/DeleteConfirmDialog";
import { Button } from "@/components/ui/button";
import { deleteProgramAction, saveProgramAction } from "@/features/training-programs/lib/actions/programs";
import { afterSave, boardDraft, defaultStart, saveInput, sessionsByDay } from "@/features/training-programs/lib/board-state";
import type { ProgramBoardData, ProgramTemplateSummary } from "@/features/training-programs/lib/types";
import type { WorkoutProgram } from "@/features/workouts/lib/types";
import { getPreviousSessionAction } from "@/lib/actions/training-sessions";
import { matchDayLabel, teamDayOn } from "@/lib/schedule/training-week";
import { addDays, shortDate, shortSpan } from "@/lib/utils/iso-date";
import { formatMeasures } from "@/lib/utils/performance-profile";
import { startOfWeek } from "@/lib/utils/schedule-week";
import { sessionToBuilderRows } from "@/lib/utils/session-import";
import { WEEKDAY_LETTERS, weekdayOf } from "@/lib/utils/weekly-schedule";
import { allRows, toBuilderBlocks } from "@/lib/workouts/builder-blocks";
import { dayOf, draftChanges, isChanged, lastBuiltWeek, lengthText, programEnd, weekOf, type ProgramFrame } from "@/lib/workouts/program-draft";
import type { SessionTemplateSummary } from "@/types/session-template";
import type { SessionExercise } from "@/types/training-session";
import { WEEK_ACTIVITY_OPTIONS, WEEK_DAYS_HE } from "../../../../content/online-intake";
import { ConfirmDialog, useLeaveGuard } from "./LeaveGuard";
import { NewProgramDialog } from "./NewProgramDialog";
import { ProgramDetailsDialog } from "./ProgramDetailsDialog";
import { ProgramEditor, type DayFacts } from "./ProgramEditor";
import { SaveProgramTemplateDialog } from "./SaveProgramTemplateDialog";
import type { MenuAct } from "./WeekCard";

interface ProgramBoardProps {
  trainee: { id: string; name: string; firstName: string };
  /** The day the address asks for. */
  date: string;
  today: string;
  data: ProgramBoardData;
  /** What an empty day can be filled from. */
  grids: WorkoutProgram[];
  templates: SessionTemplateSummary[];
  programTemplates: ProgramTemplateSummary[];
}

type Open = "new" | "details" | "keep" | "delete" | "removed" | null;

const loggedLine = (log: NonNullable<SessionExercise["logs"]>[number]) =>
  log.as_planned ? "בוצע לפי היעד" : `בוצע: ${formatMeasures(log)}`;

const dayTitle = (date: string) => `יום ${WEEK_DAYS_HE[weekdayOf(date)]}, ${shortDate(date)}`;

/** An online trainee's training weeks: a program of several, or one week in no program. */
export function ProgramBoard({ trainee, date: asked, today, data, grids, templates, programTemplates }: ProgramBoardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [{ draft, saved, stored }, setBoard] = useState(() => {
    const board = boardDraft(data);
    return { ...board, saved: board.draft };
  });
  const [date, setDate] = useState(asked);
  const [open, setOpen] = useState<Open>(null);
  const [saving, setSaving] = useState(false);

  const { frame } = draft;
  const changes = draftChanges(draft, saved, new Set(Object.keys(stored)));
  const changed = isChanged(changes);
  const { leave, question } = useLeaveGuard(changed);

  const sessions = useMemo(() => sessionsByDay(data.sessions), [data.sessions]);
  const session = sessions[date];
  const logged = (session?.exercises ?? []).flatMap((exercise) => {
    const log = exercise.logs?.[0];
    return log ? [{ id: exercise.id, name: exercise.exercise?.name_he ?? exercise.exercise?.name_en ?? "תרגיל", line: loggedLine(log) }] : [];
  });
  const shownRows = new Set(allRows(dayOf(draft, date).blocks).map((row) => row.key));

  const pickDate = (next: string) => {
    setDate(next);
    // The address follows, so a refresh or a shared link opens the same day; the page is not read again.
    window.history.replaceState(null, "", `${pathname}?date=${next}`);
  };
  /** Other weeks are another page: what is on this one is left. */
  const goTo = (next: string) => router.push(`${pathname}?date=${next}`);

  const factsOf = (day: string): DayFacts => {
    const byGame = matchDayLabel(day, data.context.game?.date ?? null);
    const type = draft.days[day]?.label ?? byGame;
    const activity = teamDayOn(data.context.teamWeek, day);
    const team = WEEK_ACTIVITY_OPTIONS.find((option) => option.value === activity?.what)?.label ?? null;
    return {
      date: day,
      title: dayTitle(day),
      type,
      byGame,
      team,
      done: Boolean(sessions[day]?.completed_at),
      strip: {
        head: WEEKDAY_LETTERS[weekdayOf(day)],
        lines: [shortDate(day), type, type === "MD" ? "משחק" : team].filter((line) => line !== null),
      },
    };
  };

  const save = async () => {
    setOpen(null);
    setSaving(true);
    try {
      const result = await saveProgramAction(saveInput(trainee.id, draft, changes, stored));
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      setBoard((now) => afterSave(now.draft, draft, now.stored, changes.removed, result.data));
      toast.success("התוכנית נשמרה");
      router.refresh();
    } catch {
      toast.error("שגיאה בשמירת התוכנית");
    } finally {
      setSaving(false);
    }
  };

  const applyDetails = async (next: ProgramFrame) => {
    if (startOfWeek(next.startsOn) === draft.firstDay) {
      setBoard((now) => ({ ...now, draft: { ...now.draft, frame: next } }));
      setOpen(null);
      return;
    }
    // Other weeks may hold workouts this screen has not read, so the move is stored and the page read anew.
    if (changed) {
      toast.error("לפני שמעבירים את התוכנית לשבוע אחר, שומרים את השינויים");
      return;
    }
    setSaving(true);
    try {
      const result = await saveProgramAction({ traineeId: trainee.id, program: next, days: [], removed: [] });
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success("התוכנית עברה לשבוע החדש");
      setOpen(null);
      goTo(next.startsOn);
      router.refresh();
    } catch {
      toast.error("שגיאה בשמירת התוכנית");
    } finally {
      setSaving(false);
    }
  };

  const loadPrevious = async (before: string) => {
    try {
      const result = await getPreviousSessionAction(trainee.id, before);
      if ("error" in result) toast.error(result.error);
      else if (!result.data) toast.error("אין אימון קודם לשחקן הזה");
      else {
        toast.success(`נטען האימון מ-${shortDate(result.data.session_date)}`);
        return toBuilderBlocks(result.data.blocks, sessionToBuilderRows(result.data));
      }
    } catch {
      toast.error("שגיאה בטעינת האימון הקודם");
    }
    return null;
  };

  const after = frame && addDays(programEnd(frame), 1);
  const others = data.programs.filter((program) => program.id !== frame?.id);
  const newProgram: MenuAct = { icon: Plus, label: "תוכנית חדשה", run: () => leave(() => setOpen("new")) };
  const elsewhere: MenuAct[] = others.map((program) => ({
    icon: CalendarRange,
    label: `${program.name}, ${shortSpan(program.startsOn, programEnd(program))}`,
    run: () => leave(() => goTo(program.startsOn)),
  }));
  const acts: MenuAct[][] = frame
    ? [
        [
          { icon: Pencil, label: "פרטי התוכנית", run: () => setOpen("details"), button: true },
          { icon: BookmarkPlus, label: "שמירה כתבנית", run: () => setOpen("keep"), disabled: lastBuiltWeek(draft) < 0, button: true },
        ],
        [newProgram, ...(after ? [{ icon: ChevronLeft, label: "השבוע שאחרי התוכנית", run: () => leave(() => goTo(after)) }] : [])],
        elsewhere,
        [{ icon: Trash2, label: "מחיקת התוכנית", run: () => leave(() => setOpen("delete")), danger: true }],
      ]
    : [[{ ...newProgram, button: true }], elsewhere];

  const weekSpan = shortSpan(draft.firstDay, addDays(draft.firstDay, 6));
  const beside = (
    <nav aria-label="מעבר בין שבועות" className="flex items-center gap-1">
      <Button variant="ghost" size="icon" className="size-11 rounded-xl lg:size-10" aria-label="שבוע קודם" onClick={() => leave(() => goTo(addDays(draft.firstDay, -7)))}>
        <ChevronRight />
      </Button>
      <span className="min-w-36 text-center text-sm font-bold tabular-nums">{weekSpan}</span>
      <Button variant="ghost" size="icon" className="size-11 rounded-xl lg:size-10" aria-label="שבוע הבא" onClick={() => leave(() => goTo(addDays(draft.firstDay, 7)))}>
        <ChevronLeft />
      </Button>
    </nav>
  );

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => leave(() => router.push(`/admin/users/${trainee.id}`))}
        className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground lg:min-h-8"
      >
        <ArrowRight className="size-4" aria-hidden="true" />
        {trainee.name}
      </button>

      <ProgramEditor
        title={frame ? frame.name : `אימונים של ${trainee.firstName}, שבוע בלי תוכנית`}
        about={
          frame
            ? [frame.goal && `מטרה: ${frame.goal}`, shortSpan(frame.startsOn, programEnd(frame)), lengthText(frame.weeks, frame.trainingDays.length)]
                .filter(Boolean)
                .join(" · ")
            : "אפשר לבנות כאן אימונים לשבוע אחד, או לפתוח תוכנית לכמה שבועות"
        }
        acts={acts}
        beside={beside}
        draft={draft}
        onChange={(next) => setBoard((now) => ({ ...now, draft: typeof next === "function" ? next(now.draft) : next }))}
        date={date}
        onDate={pickDate}
        stripDays={(week) => weekOf(draft, week)}
        factsOf={factsOf}
        typed
        own={data.means.equipment && { name: trainee.firstName, kinds: data.means.equipment }}
        logs={Object.fromEntries(logged.map((log) => [log.id, log.line]))}
        removedLogs={logged.filter((log) => !shownRows.has(log.id))}
        loadPrevious={loadPrevious}
        grids={grids}
        templates={templates}
        saving={saving}
        changed={changed}
        onSave={() => (changes.removed.length > 0 ? setOpen("removed") : void save())}
      />

      {question}
      {open === "removed" && (
        <ConfirmDialog
          title={changes.removed.length === 1 ? "למחוק אימון?" : `למחוק ${changes.removed.length} אימונים?`}
          about={`השמירה תמחק את מה שכבר נבנה ל${trainee.firstName}: ${changes.removed.map(dayTitle).join("; ")}.`}
          confirm="שמירה ומחיקה"
          onConfirm={() => void save()}
          onClose={() => setOpen(null)}
        />
      )}
      {open === "new" && (
        <NewProgramDialog
          traineeId={trainee.id}
          name={trainee.firstName}
          means={data.means}
          startsOn={defaultStart(data.programs, draft.firstDay, today)}
          templates={programTemplates}
          onOpened={(startsOn) => {
            setOpen(null);
            goTo(startsOn);
            router.refresh();
          }}
          onClose={() => setOpen(null)}
        />
      )}
      {open === "details" && frame && (
        <ProgramDetailsDialog
          frame={frame}
          built={{ weeks: lastBuiltWeek(draft) + 1, perWeek: 0 }}
          dated
          pending={saving}
          onApply={(next) => void applyDetails(next)}
          onClose={() => setOpen(null)}
        />
      )}
      {open === "keep" && frame && <SaveProgramTemplateDialog draft={draft} frame={frame} onClose={() => setOpen(null)} />}
      {open === "delete" && frame?.id && (
        <DeleteConfirmDialog
          title={`מחיקת התוכנית: ${frame.name}`}
          description={`השם, המטרה וההערות יימחקו. האימונים שנבנו ל${trainee.firstName} נשארים בימים שלהם.`}
          successMessage="התוכנית נמחקה"
          errorMessage="שגיאה במחיקת התוכנית"
          onDelete={() => deleteProgramAction(frame.id!)}
          onSuccess={() => router.refresh()}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}
