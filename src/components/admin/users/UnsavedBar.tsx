"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Shown only while a form holds changes that were not saved; its save button submits that form. */
export function UnsavedBar({
  saving,
  onCancel,
  className,
}: {
  saving: boolean;
  onCancel: () => void;
  className?: string;
}) {
  return (
    <div
      role="status"
      className={cn(
        "flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl border-2 border-forest bg-white px-4 py-2.5",
        className,
      )}
    >
      <span className="text-[14.5px] font-semibold">יש שינויים שלא נשמרו</span>
      <span className="flex gap-2">
        <Button type="submit" size="tap" className="lg:h-9 lg:rounded-md" disabled={saving}>
          {saving ? "שומר..." : "שמירה"}
        </Button>
        <Button type="button" size="tap" variant="ghost" className="lg:h-9 lg:rounded-md" onClick={onCancel} disabled={saving}>
          ביטול
        </Button>
      </span>
    </div>
  );
}
