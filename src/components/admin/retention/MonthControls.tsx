"use client";

import { useState } from "react";
import { CalendarPlus, Loader2, Lock, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { RetentionReportMonth } from "@/lib/actions/admin-retention";
import { HEBREW_MONTHS } from "@/lib/constants/hebrew-months";
import { formatRelativeTime } from "@/lib/utils/date";

export function formatReportMonth(reportMonth: string): string {
  const [year, month] = reportMonth.split("-");
  return `${HEBREW_MONTHS[Number(month) - 1]} ${year}`;
}

const BUTTON_CLASS = "h-11 rounded-xl px-3 font-bold lg:h-10";

interface MonthControlsProps {
  months: readonly RetentionReportMonth[];
  month: string;
  currentMonth: string;
  /** A month that ended keeps the report it had. */
  locked: boolean;
  busy: boolean;
  refreshing: boolean;
  onMonth: (month: string) => void;
  onRefresh: () => void;
  onCreate: (month: string) => void;
}

/** Which month's report shows, how fresh it is, and making a new one. */
export function MonthControls({
  months,
  month,
  currentMonth,
  locked,
  busy,
  refreshing,
  onMonth,
  onRefresh,
  onCreate,
}: MonthControlsProps) {
  const refreshedAt = months.find((m) => m.report_month === month)?.created_at ?? null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select dir="rtl" value={month} onValueChange={onMonth}>
        <SelectTrigger
          aria-label="חודש הדוח"
          className="rounded-xl border-forest/15 bg-card font-bold shadow-none data-[size=default]:h-11 lg:data-[size=default]:h-10"
        >
          <SelectValue placeholder="בחר חודש" />
        </SelectTrigger>
        <SelectContent>
          {months.map((m) => (
            <SelectItem key={m.report_month} value={m.report_month}>
              {formatReportMonth(m.report_month)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button
        variant="outline"
        className={BUTTON_CLASS}
        onClick={onRefresh}
        disabled={busy || locked}
        title={locked ? "דוח של חודש שהסתיים נעול" : undefined}
      >
        {refreshing ? <Loader2 className="animate-spin" aria-hidden="true" /> : <RefreshCw aria-hidden="true" />}
        רענן
      </Button>
      <CustomMonthPicker disabled={busy} currentMonth={currentMonth} onSelect={onCreate} />
      {locked ? (
        <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
          <Lock className="size-3.5" aria-hidden="true" />
          החודש הסתיים, הדוח נעול
        </span>
      ) : (
        refreshedAt && <span className="text-sm text-muted-foreground">עודכן {formatRelativeTime(refreshedAt)}</span>
      )}
    </div>
  );
}

function CustomMonthPicker({
  disabled,
  currentMonth,
  onSelect,
}: {
  disabled: boolean;
  currentMonth: string;
  onSelect: (reportMonth: string) => void;
}) {
  const thisYear = new Date().getFullYear();
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(thisYear);
  const [month, setMonth] = useState(() => new Date().getMonth() + 1);

  const submit = () => {
    const reportMonth = `${year}-${String(month).padStart(2, "0")}-01`;
    if (reportMonth < currentMonth) {
      toast.error("לא ניתן ליצור דוח לחודש שהסתיים");
      return;
    }
    onSelect(reportMonth);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" className={BUTTON_CLASS} disabled={disabled}>
          <CalendarPlus aria-hidden="true" />
          חודש מותאם
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64 space-y-3" align="start">
        <PickerField
          id="retention-custom-month"
          label="חודש"
          value={month}
          onChange={setMonth}
          options={HEBREW_MONTHS.map((label, i) => ({ value: i + 1, label }))}
        />
        <PickerField
          id="retention-custom-year"
          label="שנה"
          value={year}
          onChange={setYear}
          options={[thisYear - 1, thisYear, thisYear + 1].map((y) => ({ value: y, label: String(y) }))}
        />
        <Button size="tap" className="w-full font-bold" onClick={submit} disabled={disabled}>
          צור דוח לחודש זה
        </Button>
      </PopoverContent>
    </Popover>
  );
}

function PickerField({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  options: readonly { value: number; label: string }[];
  onChange: (value: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Select dir="rtl" value={String(value)} onValueChange={(next) => onChange(Number(next))}>
        <SelectTrigger id={id} className="w-full rounded-xl data-[size=default]:h-11">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={String(option.value)}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
