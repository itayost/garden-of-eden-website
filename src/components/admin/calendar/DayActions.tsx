"use client";

import { useState } from "react";
import { CalendarRange, CopyPlus, MessageCircle, MoreHorizontal } from "lucide-react";

import { BuildDayDialog } from "@/components/admin/schedule/BuildDayDialog";
import { BuildWeekDialog } from "@/components/admin/schedule/BuildWeekDialog";
import { copyDayText } from "@/components/admin/schedule/copy-day-text";
import { DuplicateDayDialog } from "@/components/admin/schedule/DuplicateDayDialog";
import { TOP_BAR_WIDE_CLASS } from "@/components/layout/TopBarActions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { isBuildableDay, type Week, type WeekDay } from "@/lib/utils/schedule-week";

type OpenDialog = "duplicate" | "day" | "week" | null;

/** The picked day as the WhatsApp message, in the top bar on a computer. */
export function CopyDayButton({ day }: { day: WeekDay | null }) {
  const slots = day?.slots ?? [];
  return (
    <Button
      variant="outline"
      className={TOP_BAR_WIDE_CLASS}
      disabled={slots.length === 0}
      onClick={() => copyDayText(slots)}
      aria-label="העתק כהודעת וואטסאפ"
    >
      <MessageCircle aria-hidden="true" />
      <span className="hidden xl:inline">העתק כהודעת וואטסאפ</span>
    </Button>
  );
}

interface DayMenuProps {
  week: Week;
  weekStart: string;
  date: string;
  /** Null for an empty Saturday. */
  day: WeekDay | null;
  /** Duplicating and building are admin decisions. */
  isAdmin: boolean;
  templateFailed: boolean;
  /** "bar" is the computer's top bar; "phone" also holds the WhatsApp copy, and never builds a whole week. */
  place: "bar" | "phone";
}

/** What is done to a whole day now and then: copy it, duplicate one, build from the standing week. */
export function DayMenu({ week, weekStart, date, day, isAdmin, templateFailed, place }: DayMenuProps) {
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const phone = place === "phone";
  if (!phone && !isAdmin) return null;

  const slots = day?.slots ?? [];
  const missing = templateFailed ? 0 : (day?.unbuiltBands.length ?? 0);
  const buildable = templateFailed ? [] : week.days.filter(isBuildableDay);
  const dialogProps = (name: OpenDialog) => ({
    open: dialog === name,
    onOpenChange: (open: boolean) => setDialog(open ? name : null),
  });
  const rowClass = "min-h-11 rounded-lg lg:min-h-9";

  return (
    <>
      <DropdownMenu dir="rtl">
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            aria-label={phone ? "עוד פעולות ליום" : "שכפול ובנייה"}
            className={phone ? "size-11 rounded-xl px-0 has-[>svg]:px-0" : TOP_BAR_WIDE_CLASS}
          >
            <MoreHorizontal aria-hidden="true" />
            {!phone && <span className="hidden xl:inline">שכפול ובנייה</span>}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-56 rounded-xl">
          {phone && (
            <DropdownMenuItem className={rowClass} disabled={slots.length === 0} onSelect={() => copyDayText(slots)}>
              <MessageCircle aria-hidden="true" />
              העתק כהודעת וואטסאפ
            </DropdownMenuItem>
          )}
          {isAdmin && (
            <DropdownMenuItem className={rowClass} disabled={slots.length > 0} onSelect={() => setDialog("duplicate")}>
              <CopyPlus aria-hidden="true" />
              שכפל מיום קודם
              {slots.length > 0 && <span className="text-xs text-muted-foreground">ליום ריק בלבד</span>}
            </DropdownMenuItem>
          )}
          {isAdmin && missing > 0 && (
            <DropdownMenuItem className={rowClass} onSelect={() => setDialog("day")}>
              <CalendarRange aria-hidden="true" />
              בנה את היום מהתבנית השבועית
            </DropdownMenuItem>
          )}
          {!phone && buildable.length > 0 && (
            <DropdownMenuItem className={rowClass} onSelect={() => setDialog("week")}>
              <CalendarRange aria-hidden="true" />
              בנה את כל השבוע
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <DuplicateDayDialog key={date} targetDate={date} {...dialogProps("duplicate")} />
      <BuildDayDialog targetDate={date} bandCount={missing} {...dialogProps("day")} />
      <BuildWeekDialog
        weekStart={weekStart}
        buildableCount={buildable.length}
        slotCount={buildable.reduce((total, d) => total + d.unbuiltBands.length, 0)}
        {...dialogProps("week")}
      />
    </>
  );
}
