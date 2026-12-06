"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import type { ReportDay } from "./ShiftReportForm";

interface ReportDayPickerProps {
  day: ReportDay;
  /** Newest first: today, yesterday, then the older days of the window. */
  days: readonly ReportDay[];
  onPick: (href: string) => void;
}

/** Today and yesterday as a segment; the older days of the window in a list beside it. */
export function ReportDayPicker({ day, days, onPick }: ReportDayPickerProps) {
  const recent = days.slice(0, 2);
  const older = days.slice(2);
  const olderPicked = older.some((d) => d.date === day.date);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <nav aria-label="יום הדוח" className="inline-flex overflow-hidden rounded-lg border text-sm">
        {recent.map((d) => (
          <Link
            key={d.date}
            href={d.href}
            aria-current={d.date === day.date ? "page" : undefined}
            className={cn(
              "inline-flex min-h-11 items-center px-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
              d.date === day.date ? "bg-primary font-semibold text-primary-foreground" : "hover:bg-muted",
            )}
          >
            {d.label}
          </Link>
        ))}
      </nav>
      {older.length > 0 && (
        <select
          aria-label="יום קודם"
          value={olderPicked ? day.date : ""}
          onChange={(e) => {
            const picked = older.find((d) => d.date === e.target.value);
            if (picked) onPick(picked.href);
          }}
          className={cn(
            "h-11 rounded-lg border bg-card px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            olderPicked && "border-primary bg-primary text-primary-foreground font-semibold",
          )}
        >
          <option value="" disabled>
            יום קודם
          </option>
          {older.map((d) => (
            <option key={d.date} value={d.date}>
              {d.label}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
