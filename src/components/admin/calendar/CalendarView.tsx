"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus, ShieldAlert } from "lucide-react";

import { SlotFormDialog } from "@/components/admin/schedule/SlotFormDialog";
import { ExceptionFormDialog } from "@/components/admin/schedule/week/ExceptionFormDialog";
import { TOP_BAR_BUTTON_CLASS, TopBarActions } from "@/components/layout/TopBarActions";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useCurrentBranch } from "@/features/branches/components/BranchContext";
import { BranchSwitcher } from "@/features/branches/components/BranchSwitcher";
import type { TrainerOption } from "@/lib/actions/admin-trainers-list";
import { CALENDAR_PATH } from "@/lib/navigation/calendar-views";
import { findDay, visibleDays } from "@/lib/schedule/calendar";
import type { DaySessionStatuses } from "@/lib/schedule/day-session-status";
import { hebrewWeekday } from "@/lib/utils/date";
import { addDays, shortDate } from "@/lib/utils/iso-date";
import { weekRangeLabel, type Week, type WeekDay } from "@/lib/utils/schedule-week";
import type { StaffPlanBadge } from "@/types/plans";
import type { ScheduleSlot, TraineeOption } from "@/types/schedule";
import { CalendarDayList } from "./CalendarDayList";
import { CalendarTabs } from "./CalendarTabs";
import { DateStrip } from "./DateStrip";
import { CopyDayButton, DayMenu } from "./DayActions";
import { PhoneDuty } from "./PhoneDay";
import { RosterSheet } from "./RosterSheet";
import { WeekGrid } from "./WeekGrid";

interface CalendarViewProps {
  week: Week;
  weekStart: string;
  /** The day from ?date=, already resolved by the page. */
  date: string;
  today: string;
  isAdmin: boolean;
  /** Admin, or Branch manager of the branch on screen: may Call off a past Slot. */
  canManageBranch: boolean;
  trainers: TrainerOption[];
  trainees: TraineeOption[];
  planBadges: Record<string, StaffPlanBadge>;
  /** date -> trainee id -> session status, for the name chips in the day list. */
  sessionStatuses: DaySessionStatuses;
  /** The statuses query failed; the chips then claim nothing. */
  statusesLoaded: boolean;
  /** The week's slots could not be read; never render as an empty week. */
  slotsError: string | null;
  /** The standing template could not be read; staffing cannot be claimed. */
  templateFailed: boolean;
  /** The branch's standing week takes bookings; a new slot opens to them by default. */
  branchTakesBookings: boolean;
}

/** What the slot form was opened for. A date and its staffing are one fact. */
interface SlotFormContext {
  date: string;
  slot: ScheduleSlot | null;
  day: WeekDay | null;
}

/**
 * The booking calendar: who is in which slot. It never builds sessions.
 *
 * Phone and desktop layouts render in one tree and switch with CSS. A
 * useIsMobile branch would render one layout on the server and remount on
 * hydration, closing any dialog opened in between.
 */
export function CalendarView({
  week,
  weekStart,
  date,
  today,
  isAdmin,
  canManageBranch,
  trainers,
  trainees,
  planBadges,
  sessionStatuses,
  statusesLoaded,
  slotsError,
  templateFailed,
  branchTakesBookings,
}: CalendarViewProps) {
  const { branchId } = useCurrentBranch();

  // Selecting a day inside the loaded week is client state mirrored to the
  // URL; a new ?date= from the server (week arrows) resets it.
  const [selectedDate, setSelectedDate] = useState(date);
  const [propDate, setPropDate] = useState(date);
  if (propDate !== date) {
    setPropDate(date);
    setSelectedDate(date);
  }

  const [openSlotId, setOpenSlotId] = useState<string | null>(null);
  const [slotForm, setSlotForm] = useState<SlotFormContext | null>(null);
  const [slotFormOpen, setSlotFormOpen] = useState(false);
  const [exceptionDate, setExceptionDate] = useState<string | null>(null);
  const [exceptionOpen, setExceptionOpen] = useState(false);
  // Remount counter: both dialogs initialise every field at mount.
  const [formInstance, setFormInstance] = useState(0);

  const days = visibleDays(week);
  const selectedDay = findDay(week, selectedDate);
  // Looked up from fresh props so router.refresh() updates an open sheet, and
  // a deleted slot closes it.
  const openSlot = days.flatMap((d) => d.slots).find((s) => s.id === openSlotId) ?? null;

  const hrefFor = (target: string) => `${CALENDAR_PATH}?date=${target}&branch=${branchId}`;

  const builderHrefFor = (slot: ScheduleSlot, traineeId: string) =>
    `/admin/schedule/session/${traineeId}?date=${slot.schedule_date}&slot=${slot.id}&branch=${branchId}`;

  const selectDay = (target: string) => {
    setSelectedDate(target);
    window.history.replaceState(null, "", hrefFor(target));
  };

  const openSlotForm = (context: SlotFormContext) => {
    setOpenSlotId(null);
    setSlotForm(context);
    setFormInstance((n) => n + 1);
    setSlotFormOpen(true);
  };

  const openException = (day: WeekDay) => {
    setExceptionDate(day.date);
    setFormInstance((n) => n + 1);
    setExceptionOpen(true);
  };

  const dayLabel = `${hebrewWeekday(selectedDate).replace("יום ", "")} · ${shortDate(selectedDate)}`;
  const inLoadedWeek = (target: string) => target >= weekStart && target <= addDays(weekStart, 6);
  const dayArrow = (delta: number) => {
    const target = addDays(selectedDate, delta);
    return inLoadedWeek(target) ? { onClick: () => selectDay(target) } : { href: hrefFor(target) };
  };

  const addToSelectedDay = () => openSlotForm({ date: selectedDate, slot: null, day: selectedDay });
  const dayMenu = (place: "bar" | "phone") => (
    <DayMenu
      week={week}
      weekStart={weekStart}
      date={selectedDate}
      day={selectedDay}
      isAdmin={isAdmin}
      templateFailed={templateFailed}
      place={place}
    />
  );

  return (
    <div className="space-y-3.5 lg:space-y-5">
      {!slotsError && (
        <TopBarActions>
          <span className="hidden text-sm font-bold tabular-nums lg:inline">{dayLabel}:</span>
          <CopyDayButton day={selectedDay} />
          {dayMenu("bar")}
          <Button variant="brand" className={TOP_BAR_BUTTON_CLASS} aria-label="סלוט חדש" onClick={addToSelectedDay}>
            <Plus aria-hidden="true" />
            <span>
              סלוט<span className="max-lg:hidden"> חדש</span>
            </span>
          </Button>
        </TopBarActions>
      )}

      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <CalendarTabs />

        <div className="flex min-w-0 items-center gap-2">
          {/* Phone: one day at a time. RTL: "previous" points right. */}
          <div className="flex items-center gap-2 lg:hidden">
            <ArrowButton label="יום קודם" icon="prev" {...dayArrow(-1)} />
            <span className="whitespace-nowrap text-[15px] font-bold tabular-nums">{dayLabel}</span>
            <ArrowButton label="יום הבא" icon="next" {...dayArrow(1)} />
          </div>

          {/* Computer: a week at a time. */}
          <div className="hidden items-center gap-3 lg:flex">
            <ArrowButton label="שבוע קודם" icon="prev" href={hrefFor(addDays(weekStart, -7))} />
            <bdi dir="ltr" className="font-display text-2xl leading-none tracking-normal tabular-nums">
              {weekRangeLabel(weekStart)}
            </bdi>
            <ArrowButton label="שבוע הבא" icon="next" href={hrefFor(addDays(weekStart, 7))} />
          </div>

          {/* Inside the loaded week "today" is client state: a Link to the same
              server date would leave the selection where it was. */}
          {selectedDate !== today &&
            (inLoadedWeek(today) ? (
              <Button variant="ghost" className="h-11 rounded-xl px-3 lg:h-10" onClick={() => selectDay(today)}>
                היום
              </Button>
            ) : (
              <Button variant="ghost" className="h-11 rounded-xl px-3 lg:h-10" asChild>
                <Link href={`${CALENDAR_PATH}?branch=${branchId}`}>היום</Link>
              </Button>
            ))}
        </div>

        <div className="ms-auto flex items-center gap-2">
          <BranchSwitcher />
          <Button variant="outline" className="hidden h-10 rounded-xl font-bold lg:inline-flex" asChild>
            <Link href="/admin/safety">
              <ShieldAlert className="text-destructive" aria-hidden="true" />
              נוהל בטיחות
            </Link>
          </Button>
        </div>
      </div>

      {slotsError ? (
        <Card className="border-destructive">
          <CardContent className="py-12 text-center text-destructive">{slotsError}</CardContent>
        </Card>
      ) : (
        <>
          <div className="space-y-3.5 lg:hidden">
            <DateStrip days={days} selectedDate={selectedDate} onSelect={selectDay} />
            <PhoneDuty
              day={selectedDay}
              templateFailed={templateFailed}
              isAdmin={isAdmin}
              trainers={trainers}
              menu={dayMenu("phone")}
            />
            <CalendarDayList
              day={selectedDay}
              onOpenSlot={(slot) => setOpenSlotId(slot.id)}
              onAddSlot={addToSelectedDay}
              statuses={sessionStatuses[selectedDate] ?? {}}
              statusesLoaded={statusesLoaded}
              builderHrefFor={builderHrefFor}
            />
          </div>

          <div className="hidden lg:block">
            <WeekGrid
              days={days}
              selectedDate={selectedDate}
              isAdmin={isAdmin}
              templateFailed={templateFailed}
              trainers={trainers}
              onSelectDay={selectDay}
              onAddSlot={(day) => openSlotForm({ date: day.date, slot: null, day })}
              onOpenSlot={(slot) => setOpenSlotId(slot.id)}
              onAddException={openException}
            />
          </div>
        </>
      )}

      {/*
        Keyed by the open slot so each opening mounts a fresh sheet: the day's
        sessions are read on mount, and a session another trainer built
        meanwhile is never served from the last opening's state.
      */}
      <RosterSheet
        key={openSlot?.id ?? "closed"}
        slot={openSlot}
        onClose={() => setOpenSlotId(null)}
        trainees={trainees}
        planBadges={planBadges}
        isAdmin={isAdmin}
        canManageBranch={canManageBranch}
        onEditDetails={(slot) => openSlotForm({ date: slot.schedule_date, slot, day: findDay(week, slot.schedule_date) })}
      />

      {slotForm && (
        <SlotFormDialog
          key={`slot-${formInstance}`}
          open={slotFormOpen}
          onOpenChange={setSlotFormOpen}
          date={slotForm.date}
          slot={slotForm.slot}
          trainers={trainers}
          trainees={trainees}
          onDuty={slotForm.day?.onDuty ?? null}
          defaultBookable={branchTakesBookings}
          contextLabel={`${hebrewWeekday(slotForm.date)} · ${shortDate(slotForm.date)}`}
        />
      )}

      {exceptionDate && (
        <ExceptionFormDialog
          key={`exception-${formInstance}`}
          open={exceptionOpen}
          onOpenChange={setExceptionOpen}
          trainers={trainers}
          defaultDate={exceptionDate}
          canEdit={isAdmin}
        />
      )}
    </div>
  );
}

type ArrowButtonProps = { label: string; icon: "prev" | "next" } & (
  | { href: string; onClick?: never }
  | { onClick: () => void; href?: never }
);

/** RTL: "previous" is a right-pointing chevron. */
function ArrowButton({ label, icon, href, onClick }: ArrowButtonProps) {
  const Icon = icon === "prev" ? ChevronRight : ChevronLeft;
  const className = "size-11 rounded-xl px-0 has-[>svg]:px-0 lg:size-10";
  if (href) {
    return (
      <Button variant="outline" className={className} asChild aria-label={label}>
        <Link href={href}>
          <Icon aria-hidden="true" />
        </Link>
      </Button>
    );
  }
  return (
    <Button variant="outline" className={className} onClick={onClick} aria-label={label}>
      <Icon aria-hidden="true" />
    </Button>
  );
}
