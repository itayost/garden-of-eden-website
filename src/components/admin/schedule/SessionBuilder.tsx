"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookmarkPlus,
  Copy,
  History,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BlocksEditor, takeAdded } from "@/features/workouts/components/blocks/BlocksEditor";
import { BlockTypeMenu } from "@/features/workouts/components/blocks/BlockTypeMenu";
import { freshKey } from "@/features/workouts/components/blocks/fresh-key";
import { TopBarActions, TOP_BAR_BUTTON_CLASS } from "@/components/layout/TopBarActions";
import type { WorkoutProgram } from "@/features/workouts/lib/types";
import {
  deleteSessionAction,
  getPreviousSessionAction,
  upsertSessionAction,
} from "@/lib/actions/training-sessions";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/utils/date";
import { formatMeasures } from "@/lib/utils/performance-profile";
import { sessionToBuilderRows } from "@/lib/utils/session-import";
import { WeekActions } from "@/features/training-week/components/WeekActions";
import { MAX_BLOCKS } from "@/lib/workouts/blocks";
import {
  addPlainRows,
  type AddResult,
  allRows,
  blocksToInput,
  type BuilderBlock,
  importBlocks,
  newBlock,
  storedKeys,
  toBuilderBlocks,
  withStoredKeys,
} from "@/lib/workouts/builder-blocks";
import type { SessionTemplateSummary } from "@/types/session-template";
import type { SessionExercise, TrainingSession } from "@/types/training-session";
import { CopyFromProgramDialog } from "./CopyFromProgramDialog";
import { CopyFromTemplateDialog } from "./CopyFromTemplateDialog";
import { SaveAsTemplateDialog } from "./SaveAsTemplateDialog";

/** What the trainee did, in one line. */
const loggedLine = (log: NonNullable<SessionExercise["logs"]>[number]) => (log.as_planned ? "בוצע לפי היעד" : `בוצע: ${formatMeasures(log)}`);

interface SessionBuilderProps {
  traineeId: string;
  traineeName: string;
  /** ISO YYYY-MM-DD — the day this session is for. */
  date: string;
  /** Slot the builder was opened from, recorded on the session. */
  slotId: string | null;
  /** The branch the worklist was showing, so "back" returns to it. */
  branchId: string | null;
  /** Existing session for this trainee+date, or null when building fresh. */
  session: TrainingSession | null;
  loadError: string | null;
  programs: WorkoutProgram[];
  templates: SessionTemplateSummary[];
  /**
   * An online trainee's week strip, rendered on the server; the builder adds
   * the week acts under it. With it, saving and deleting stay on this day
   * instead of returning to the calendar's list.
   */
  weekStrip?: ReactNode;
  /** Where "back" leads instead of the calendar's list (an online trainee is not on it). */
  backHref?: string;
}

export function SessionBuilder({
  traineeId,
  traineeName,
  date,
  slotId,
  branchId,
  session,
  loadError,
  programs,
  templates,
  weekStrip,
  backHref: backHrefOverride,
}: SessionBuilderProps) {
  const router = useRouter();
  const [blocks, setBlocks] = useState<BuilderBlock[]>(() =>
    toBuilderBlocks(session?.blocks ?? null, session ? sessionToBuilderRows(session) : []),
  );
  // Every act makes a new list, so "not the one last saved" is "changed".
  const [savedBlocks, setSavedBlocks] = useState(blocks);
  const changed = blocks !== savedBlocks;
  const rows = useMemo(() => allRows(blocks), [blocks]);
  const [copyProgramOpen, setCopyProgramOpen] = useState(false);
  const [copyTemplateOpen, setCopyTemplateOpen] = useState(false);
  const [saveTemplateOpen, setSaveTemplateOpen] = useState(false);
  // Bumped only on OPEN, so the name field re-prefills each time without the
  // close animation being cut short by a remount. Same idiom as the task
  // duplicate flow.
  const [saveTemplateInstance, setSaveTemplateInstance] = useState(0);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  // Rows stored by a save from this screen, known before the page re-reads the session.
  const [storedIds, setStoredIds] = useState<string[]>([]);
  const [deleting, setDeleting] = useState(false);
  const [loadingPrevious, setLoadingPrevious] = useState(false);

  const sessionTemplates = templates.filter((template) => template.kind === "session");
  const backHref =
    backHrefOverride ?? `/admin/schedule?date=${date}${branchId ? `&branch=${branchId}` : ""}`;

  // What the trainee actually did — keyed by SESSION-EXERCISE id (the row key
  // of existing rows), so two rows of the same library exercise keep their own
  // logs. Logs whose row was removed still render in an aside below the list:
  // deleting a row must not hide what the trainee actually did.
  const logByRowKey = useMemo(() => {
    const map: Record<string, string> = {};
    for (const exercise of session?.exercises ?? []) {
      const log = exercise.logs?.[0];
      if (log) map[exercise.id] = loggedLine(log);
    }
    return map;
  }, [session]);

  const orphanedLogs = useMemo(() => {
    const rowKeys = new Set(rows.map((row) => row.key));
    return (session?.exercises ?? [])
      .filter((exercise) => (exercise.logs?.length ?? 0) > 0 && !rowKeys.has(exercise.id))
      .map((exercise) => ({
        id: exercise.id,
        name: exercise.exercise?.name_he ?? exercise.exercise?.name_en ?? "תרגיל",
        line: loggedLine(exercise.logs![0]),
      }));
  }, [session, rows]);

  // Leaving with unsaved work asks first; closing the tab is the browser's own question.
  useEffect(() => {
    if (!changed) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed]);

  // Everything brought in joins what is there: wiping exercises the trainer
  // already tuned would be silent data loss.
  const bringIn = (result: AddResult) => setBlocks(takeAdded(result));

  const loadPrevious = async () => {
    setLoadingPrevious(true);
    try {
      const result = await getPreviousSessionAction(traineeId, date);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      if (!result.data) {
        toast.error("אין אימון קודם למתאמן הזה");
        return;
      }
      bringIn(importBlocks(blocks, toBuilderBlocks(result.data.blocks, sessionToBuilderRows(result.data)), freshKey));
      toast.success(
        `נטען האימון מ-${formatDate(result.data.session_date)}, אפשר לערוך ולשמור`,
      );
    } catch {
      toast.error("שגיאה בטעינת האימון הקודם");
    } finally {
      setLoadingPrevious(false);
    }
  };

  const handleSave = async () => {
    if (rows.length === 0) {
      toast.error("יש להוסיף לפחות תרגיל אחד");
      return;
    }
    setSaving(true);
    try {
      const input = blocksToInput(blocks);
      const stored = new Set([...(session?.exercises ?? []).map((exercise) => exercise.id), ...storedIds]);
      const sent = rows.map((row) => (stored.has(row.key) ? row.key : null));
      const result = await upsertSessionAction({
        traineeId,
        sessionDate: date,
        slotId,
        notes: null,
        blocks: input.blocks,
        // A stored row says which one it is, so what the trainee logged on it stays with it.
        exercises: input.exercises.map((exercise, index) => ({ ...exercise, id: sent[index] })),
      });
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success("האימון נשמר");
      const keys = storedKeys(rows, result.data.rows);
      const saved = withStoredKeys(blocks, keys);
      setStoredIds([...keys.values()]);
      // An edit made while saving stays, still unsaved, on the renamed rows.
      setBlocks((current) => (current === blocks ? saved : withStoredKeys(current, keys)));
      setSavedBlocks(saved);
      if (!weekStrip) router.push(backHref);
      router.refresh();
    } catch {
      toast.error("שגיאה בשמירת האימון");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!session) return;
    setDeleting(true);
    try {
      const result = await deleteSessionAction(session.id);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success("האימון נמחק");
      if (!weekStrip) router.push(backHref);
      router.refresh();
    } catch {
      toast.error("שגיאה במחיקת האימון");
    } finally {
      setDeleting(false);
    }
  };

  if (loadError) {
    return (
      <Card className="border-destructive">
        <CardContent className="space-y-4 py-12 text-center">
          <p className="text-destructive">{loadError}</p>
          <Button variant="outline" asChild>
            <Link href={backHref}>
              <ArrowRight className="me-2 h-4 w-4" />
              חזרה לרשימה
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    // pb-28 clears the sticky action bar on mobile.
    <div className="space-y-6 pb-28 md:pb-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl text-forest">
            אימון עבור {traineeName}
          </h1>
          <p className="text-sm text-muted-foreground">
            {formatDate(date)}
            {session ? ` · נבנה על ידי ${session.built_by_name}` : ""}
            {session?.completed_at ? " · הושלם" : ""}
          </p>
        </div>
        <Button variant="ghost" asChild>
          <Link href={backHref}>
            <ArrowRight className="me-2 h-4 w-4" />
            חזרה לרשימה
          </Link>
        </Button>
      </div>

      {weekStrip && (
        <div className="space-y-3 rounded-2xl border border-forest/10 bg-card p-3">
          {weekStrip}
          {/* Unsaved rows on an empty day keep that day out of the copy. */}
          <WeekActions traineeId={traineeId} day={date} keepOpenDay={!session && rows.length > 0} />
        </div>
      )}

      {/* The three copy sources are one intent and share a menu; saving as a
          template is an export, so it sits apart, beside deleting. */}
      <div className="flex flex-wrap items-center gap-2">
        <DropdownMenu dir="rtl">
          <DropdownMenuTrigger asChild>
            <Button variant="outline" disabled={loadingPrevious}>
              {loadingPrevious ? (
                <Loader2 className="me-2 h-4 w-4 animate-spin" />
              ) : (
                <Copy className="me-2 h-4 w-4" />
              )}
              ייבוא מ...
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem
              onSelect={() => setCopyTemplateOpen(true)}
              disabled={sessionTemplates.length === 0}
            >
              <BookmarkPlus className="me-2 h-4 w-4" />
              מתבנית
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => setCopyProgramOpen(true)}
              disabled={programs.length === 0}
            >
              <Copy className="me-2 h-4 w-4" />
              מתוכנית
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={loadPrevious}>
              <History className="me-2 h-4 w-4" />
              מאימון קודם
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Button
          variant="outline"
          className="ms-auto"
          onClick={() => {
            setSaveTemplateInstance((n) => n + 1);
            setSaveTemplateOpen(true);
          }}
          disabled={rows.length === 0}
        >
          <BookmarkPlus className="me-2 h-4 w-4" />
          שמירה כתבנית
        </Button>
        {session && (
          <Button variant="outline" size="icon" className="text-destructive" aria-label="מחיקת האימון" onClick={() => setDeleteOpen(true)}>
            <Trash2 />
          </Button>
        )}
      </div>

      <BlocksEditor
        blocks={blocks}
        onChange={setBlocks}
        logByRowKey={logByRowKey}
        addInBar
        savedBlocks={templates.filter((template) => template.kind === "block")}
      />

      {orphanedLogs.length > 0 && (
        <Card className="py-0">
          <CardContent className="space-y-1 px-4 py-3">
            <p className="text-xs font-semibold text-muted-foreground">
              רישומים של המתאמן לתרגילים שהוסרו מהאימון:
            </p>
            {orphanedLogs.map((log) => (
              <p key={log.id} className="text-xs text-muted-foreground tabular-nums">
                {log.name}:{" "}
                <span className="font-medium text-done-ink">{log.line}</span>
              </p>
            ))}
          </CardContent>
        </Card>
      )}

      {/* The save button is in the top bar on a computer; below that it stays
          at the bottom of the screen, with a block to add beside it. */}
      <TopBarActions>
        {changed && <span className="hidden text-[13.5px] text-muted-foreground lg:inline">יש שינויים שלא נשמרו</span>}
        <Button
          variant="brand"
          className={cn(TOP_BAR_BUTTON_CLASS, "hidden px-7 lg:inline-flex")}
          onClick={handleSave}
          disabled={saving || rows.length === 0}
        >
          {saving && <Loader2 className="animate-spin" />}
          שמירה
        </Button>
      </TopBarActions>
      <div className="z-40 flex gap-2 border-t border-forest/10 bg-background px-4 pt-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] max-md:fixed max-md:inset-x-0 max-md:bottom-0 md:sticky md:-mx-4 md:bottom-0 lg:hidden">
        <BlockTypeMenu onPick={(type) => setBlocks([...blocks, newBlock(freshKey(), type)])}>
          <Button variant="outline" size="tap" className="h-12" disabled={blocks.length >= MAX_BLOCKS}>
            <Plus />
            בלוק
          </Button>
        </BlockTypeMenu>
        <Button
          variant="brand"
          size="tap"
          className="h-12 flex-1"
          onClick={handleSave}
          disabled={saving || rows.length === 0}
        >
          {saving && <Loader2 className="animate-spin" />}
          שמירה
        </Button>
      </div>

      <CopyFromTemplateDialog
        open={copyTemplateOpen}
        onOpenChange={setCopyTemplateOpen}
        templates={sessionTemplates}
        onImport={(incoming) => bringIn(importBlocks(blocks, incoming, freshKey))}
      />

      <CopyFromProgramDialog
        open={copyProgramOpen}
        onOpenChange={setCopyProgramOpen}
        programs={programs}
        onImport={(incoming) => bringIn(addPlainRows(blocks, incoming, freshKey()))}
      />

      <SaveAsTemplateDialog
        key={saveTemplateInstance}
        open={saveTemplateOpen}
        onOpenChange={setSaveTemplateOpen}
        blocks={blocks}
        defaultName={`אימון ${formatDate(date)}`}
      />

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>מחיקת אימון</AlertDialogTitle>
            <AlertDialogDescription>
              האימון של {traineeName} ל-{formatDate(date)} יימחק לצמיתות.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>ביטול</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                handleDelete();
              }}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? "מוחק..." : "מחיקה"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
