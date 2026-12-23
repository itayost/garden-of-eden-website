"use client";

import {
  useState,
  useTransition,
  useMemo,
  useCallback,
  useEffect,
  useRef,
} from "react";
import { CalendarPlus, Loader2 } from "lucide-react";
import { LIST_CARD_CLASS, LIST_EMPTY_CLASS } from "@/components/admin/lists/list-styles";
import { TabStrip } from "@/components/admin/lists/TabStrip";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { formatReportMonth, MonthControls } from "./MonthControls";
import { RetentionTable } from "./RetentionTable";
import { ChurnedCustomersTab } from "./ChurnedCustomersTab";
import { EndingSoonTab } from "./EndingSoonTab";
import { AbsentPlayersTab } from "@/features/absence/components/AbsentPlayersTab";
import type { CallerAbsenceResult } from "@/features/absence/lib/caller";
import type {
  EndingRetention,
  EndingRetentionResult,
  EndingRetentionRow,
} from "@/lib/retention/ending-soon-load";
import type { RetentionNoteKey } from "@/lib/retention/note-key";
import {
  replaceKeyedNote,
  withNote,
  withTrainer,
  type NoteUpdate,
} from "@/lib/retention/note-change";
import {
  getRetentionReport,
  getRetentionNotes,
  upsertRetentionNote,
  setRetentionTrainer,
  refreshRetentionReport,
} from "@/lib/actions/admin-retention";
import { createChurnedCustomer } from "@/lib/actions/admin-churned-customers";
import type { TrainerOption } from "@/lib/actions/admin-trainers-list";
import { getAttendanceMonthKeys } from "@/lib/arbox/retention";
import type { RetentionEntry } from "@/lib/arbox/retention";
import type { RetentionViewData } from "@/lib/arbox/retention-branches";
import type {
  RetentionReportMonth,
  RetentionNote,
} from "@/lib/actions/admin-retention";
import type { ChurnedCustomer } from "@/lib/actions/admin-churned-customers";
import type { NoteColor } from "@/lib/validations/churned-customers";
import { buildChurnedKey } from "@/lib/utils/churned-key";
import { toast } from "sonner";

function upsertMonthInList(
  months: readonly RetentionReportMonth[],
  reportMonth: string,
  refreshedAt: string,
): readonly RetentionReportMonth[] {
  const existingIndex = months.findIndex(
    (m) => m.report_month === reportMonth,
  );
  if (existingIndex !== -1) {
    if (months[existingIndex].created_at === refreshedAt) return months;
    return months.map((m, i) =>
      i === existingIndex ? { ...m, created_at: refreshedAt } : m,
    );
  }
  const entry = { report_month: reportMonth, created_at: refreshedAt };
  const insertIndex = months.findIndex((m) => m.report_month < reportMonth);
  if (insertIndex === -1) return [...months, entry];
  return [...months.slice(0, insertIndex), entry, ...months.slice(insertIndex)];
}

interface RetentionPageClientProps {
  months: readonly RetentionReportMonth[];
  initialMonth: string;
  currentMonth: string;
  initialData: RetentionViewData | null;
  initialNotes: ReadonlyMap<string, RetentionNote>;
  initialChurned: readonly ChurnedCustomer[];
  traineePositions: Readonly<Record<string, string | null>>;
  trainers: TrainerOption[];
  /** The ending-soon tab, already scoped to the caller's branches. */
  initialEnding: EndingRetentionResult;
  /** The tab to open on: ?tab= on the page, "monthly" by default. */
  initialTab: string;
  /** Players away two weeks and every last training, already scoped to the caller's branches. */
  absence: CallerAbsenceResult;
}

export function RetentionPageClient({
  months: initialMonths,
  initialMonth,
  currentMonth,
  initialData,
  initialNotes,
  initialChurned,
  traineePositions,
  trainers,
  initialEnding,
  initialTab,
  absence,
}: RetentionPageClientProps) {
  const [tab, setTab] = useState(initialTab);
  const absenceData = absence.success ? absence.data : null;
  // Without Arbox, an Arbox member's last training would read as weeks ago: the column is left out.
  const lastTrained = absenceData && !absenceData.arboxFailed ? absenceData : null;
  const absentWaiting = absenceData ? absenceData.players.filter((p) => p.calledOn === null).length : null;
  const [allMonths, setAllMonths] =
    useState<readonly RetentionReportMonth[]>(initialMonths);
  const [selectedMonth, setSelectedMonth] = useState(initialMonth);
  const [data, setData] = useState<RetentionViewData | null>(initialData);
  const [notes, setNotes] =
    useState<ReadonlyMap<string, RetentionNote>>(initialNotes);
  const [churned, setChurned] =
    useState<readonly ChurnedCustomer[]>(initialChurned);
  const [ending, setEnding] = useState<EndingRetention | null>(
    initialEnding.success ? initialEnding.data : null,
  );
  const endingError = initialEnding.success ? null : initialEnding.error;
  // The month on screen when a save returns, not when it started: a save
  // still in flight after a month switch must not land in the new month.
  const selectedMonthRef = useRef(initialMonth);
  useEffect(() => {
    selectedMonthRef.current = selectedMonth;
  }, [selectedMonth]);
  const [isPending, startTransition] = useTransition();
  const [isRefreshing, startRefreshTransition] = useTransition();

  const movedKeys = useMemo(
    () =>
      new Set(churned.map((c) => buildChurnedKey(c.name, c.end_date))),
    [churned],
  );

  const handleMoveToChurned = useCallback(
    async (
      entry: Pick<RetentionEntry, "name" | "end_date">,
      note: string,
      noteColor: NoteColor,
      assignedTrainerId: string | null,
    ) => {
      const result = await createChurnedCustomer({
        name: entry.name,
        endDate: entry.end_date,
        note,
        noteColor,
        assignedTrainerId,
      });
      if (result.error || !result.data) {
        toast.error(result.error ?? "שגיאה בהעברה");
        return;
      }
      setChurned((prev) => [result.data!, ...prev]);
      toast.success("הועבר ללקוחות שעזבו");
    },
    [],
  );

  const loadMonth = useCallback((month: string) => {
    startTransition(async () => {
      try {
        const [result, notesResult] = await Promise.all([
          getRetentionReport(month),
          getRetentionNotes(month),
        ]);
        setData(result);
        setNotes(notesResult);
      } catch (err) {
        console.error("[Retention] Failed to load report:", err);
        setData(null);
        setNotes(new Map());
      }
    });
  }, []);

  const handleMonthChange = (month: string) => {
    setSelectedMonth(month);
    loadMonth(month);
  };

  const handleRefresh = useCallback(
    (target: string, options: { switchTo?: boolean } = {}) => {
      startRefreshTransition(async () => {
        const result = await refreshRetentionReport(target);
        if (result.error || !result.data || !result.refreshedAt) {
          toast.error(result.error ?? "שגיאה בריענון הדוח");
          return;
        }
        const refreshedAt = result.refreshedAt;
        setAllMonths((prev) => upsertMonthInList(prev, target, refreshedAt));
        if (options.switchTo && target !== selectedMonth) {
          setSelectedMonth(target);
          setData(result.data);
          try {
            const newNotes = await getRetentionNotes(target);
            setNotes(newNotes);
          } catch {
            setNotes(new Map());
          }
        } else if (target === selectedMonth) {
          setData(result.data);
        }
        toast.success("הדוח עודכן");
      });
    },
    [selectedMonth],
  );

  // One note record can show in the month's report and in the ending-soon
  // tab; a saved change is applied to both copies.
  const applyNoteChange = useCallback(
    (key: RetentionNoteKey, update: NoteUpdate) => {
      setEnding(
        (prev) =>
          prev && {
            ending: replaceKeyedNote(prev.ending, key, update),
            expired: replaceKeyedNote(prev.expired, key, update),
          },
      );
      if (key.reportMonth !== selectedMonthRef.current) return;
      setNotes((prev) => {
        const next = new Map(prev);
        const value = update(prev.get(key.phone));
        if (value) next.set(key.phone, value);
        else next.delete(key.phone);
        return next;
      });
    },
    [],
  );

  const saveNote = useCallback(
    async (
      key: RetentionNoteKey,
      traineeName: string,
      note: string,
      noteColor: NoteColor,
    ) => {
      const { error } = await upsertRetentionNote(
        key.reportMonth,
        key.phone,
        traineeName,
        note,
        noteColor,
      );
      if (error) {
        toast.error(error);
        return;
      }
      applyNoteChange(key, (existing) =>
        withNote(existing, note, noteColor, new Date().toISOString()),
      );
    },
    [applyNoteChange],
  );

  const assignTrainer = useCallback(
    async (
      key: RetentionNoteKey,
      traineeName: string,
      trainerId: string | null,
    ) => {
      const { error } = await setRetentionTrainer(
        key.reportMonth,
        key.phone,
        traineeName,
        trainerId,
      );
      if (error) {
        toast.error(error);
        return;
      }
      applyNoteChange(key, (existing) =>
        withTrainer(existing, trainerId, new Date().toISOString()),
      );
    },
    [applyNoteChange],
  );

  const handleSaveNote = useCallback(
    (
      traineePhone: string,
      traineeName: string,
      note: string,
      noteColor: NoteColor,
    ) =>
      saveNote(
        { reportMonth: selectedMonth, phone: traineePhone },
        traineeName,
        note,
        noteColor,
      ),
    [saveNote, selectedMonth],
  );

  const handleAssignTrainer = useCallback(
    (traineePhone: string, traineeName: string, trainerId: string | null) =>
      assignTrainer(
        { reportMonth: selectedMonth, phone: traineePhone },
        traineeName,
        trainerId,
      ),
    [assignTrainer, selectedMonth],
  );

  const handleEndingNote = useCallback(
    (row: EndingRetentionRow, note: string, noteColor: NoteColor) =>
      saveNote(row.noteKey, row.traineeName, note, noteColor),
    [saveNote],
  );

  const handleEndingTrainer = useCallback(
    (row: EndingRetentionRow, trainerId: string | null) =>
      assignTrainer(row.noteKey, row.traineeName, trainerId),
    [assignTrainer],
  );

  const handleEndingMove = useCallback(
    (
      row: EndingRetentionRow,
      note: string,
      noteColor: NoteColor,
      trainerId: string | null,
    ) =>
      handleMoveToChurned(
        { name: row.moveAs.name, end_date: row.moveAs.endDate },
        note,
        noteColor,
        trainerId,
      ),
    [handleMoveToChurned],
  );

  const monthKeys = useMemo(
    () => (selectedMonth ? getAttendanceMonthKeys(selectedMonth) : []),
    [selectedMonth],
  );

  // Past months are frozen snapshots — refreshing would overwrite them with
  // live Arbox data whose end-dates have since moved forward.
  const isLocked = selectedMonth < currentMonth;
  const refreshDisabled = isRefreshing || isPending || isLocked;

  const loadingText = <p className={cn(LIST_CARD_CLASS, LIST_EMPTY_CLASS)}>טוען...</p>;

  const generateCta = (
    <div className={cn(LIST_CARD_CLASS, LIST_EMPTY_CLASS, "space-y-4")}>
      <p>
        {isLocked
          ? `לא נשמר דוח עבור ${formatReportMonth(selectedMonth)}. דוחות של חודשים שהסתיימו נעולים ולא ניתן ליצור אותם כעת.`
          : `אין דוח עדיין עבור ${formatReportMonth(selectedMonth)}.`}
      </p>
      {!isLocked && (
        <Button size="tap" className="font-bold" onClick={() => handleRefresh(selectedMonth)} disabled={refreshDisabled}>
          {isRefreshing ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <CalendarPlus aria-hidden="true" />
          )}
          צור דוח
        </Button>
      )}
    </div>
  );

  const tabs = [
    { key: "monthly", label: "מנוי חודשי", count: data?.monthly.length },
    { key: "pro", label: "מנוי PRO", count: data?.pro.length },
    { key: "training_card", label: "כרטיסת אימונים", count: data?.training_card.length },
    { key: "ending", label: "מסתיימים בקרוב", count: ending?.ending.length },
    { key: "absent", label: "לא מגיעים", count: absentWaiting },
    { key: "churned", label: "לקוחות שעזבו" },
  ];

  return (
    <Tabs value={tab} onValueChange={setTab} dir="rtl" className="gap-4 lg:gap-5">
      <TabStrip label="רשימות שימור" tabs={tabs} active={tab} />

      <TabsContent value="absent">
        <AbsentPlayersTab data={absenceData} error={absence.success ? null : absence.error} />
      </TabsContent>

      {/* Not tied to the month picker, so a month load leaves it in place. */}
      <TabsContent value="ending">
        <EndingSoonTab
          data={ending}
          error={endingError}
          trainers={trainers}
          traineePositions={traineePositions}
          movedKeys={movedKeys}
          onSaveNote={handleEndingNote}
          onAssignTrainer={handleEndingTrainer}
          onMoveToChurned={handleEndingMove}
          lastTrained={lastTrained}
        />
      </TabsContent>

      {(["monthly", "pro", "training_card"] as const).map((category) => (
        <TabsContent key={category} value={category} className="space-y-3">
          <MonthControls
            months={allMonths}
            month={selectedMonth}
            currentMonth={currentMonth}
            locked={isLocked}
            busy={isRefreshing || isPending}
            refreshing={isRefreshing}
            onMonth={handleMonthChange}
            onRefresh={() => handleRefresh(selectedMonth)}
            onCreate={(month) => handleRefresh(month, { switchTo: true })}
          />
          {isPending ? (
            loadingText
          ) : data ? (
            <RetentionTable
              reportMonth={selectedMonth}
              entries={data[category]}
              monthKeys={monthKeys}
              notes={notes}
              onSaveNote={handleSaveNote}
              traineePositions={traineePositions}
              trainers={trainers}
              onAssignTrainer={handleAssignTrainer}
              movedKeys={movedKeys}
              onMoveToChurned={handleMoveToChurned}
              lastTrained={lastTrained}
            />
          ) : (
            generateCta
          )}
        </TabsContent>
      ))}

      <TabsContent value="churned">
        <ChurnedCustomersTab rows={churned} setRows={setChurned} trainers={trainers} />
      </TabsContent>
    </Tabs>
  );
}
