"use client";

import Papa from "papaparse";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { TOP_BAR_WIDE_CLASS, TopBarActions } from "@/components/layout/TopBarActions";
import { Button } from "@/components/ui/button";
import { formatIsoDay } from "@/lib/utils/date";
import { israelDateStr } from "@/lib/utils/israel-time";
import type { TraineeCourseProgress } from "@/features/course/lib/lesson-views";

interface CourseProgressExportButtonProps {
  trainees: readonly TraineeCourseProgress[];
  lessonTotal: number;
}

/** The progress table as a file: in the top bar on a computer, under the list on a phone. */
export function CourseProgressExportButton({
  trainees,
  lessonTotal,
}: CourseProgressExportButtonProps) {
  const handleExport = () => {
    if (trainees.length === 0) {
      toast.error("אין נתונים לייצוא");
      return;
    }

    const rows = trainees.map((trainee) => ({
      "שם מתאמן": trainee.fullName,
      "סניף": trainee.branches.join(", "),
      "שיעורים שהושלמו": trainee.doneCount,
      "מתוך": lessonTotal,
      "אחוז השלמה":
        lessonTotal > 0
          ? Math.round((trainee.doneCount / lessonTotal) * 100)
          : 0,
      "צפייה אחרונה": trainee.lastViewedAt ? formatIsoDay(israelDateStr(trainee.lastViewedAt)) : "",
    }));

    const csv = Papa.unparse(rows);
    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `התקדמות-קורס-${formatDateForFilename(new Date())}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);

    toast.success(`יוצאו ${trainees.length} מתאמנים`);
  };

  const button = (className: string) => (
    <Button onClick={handleExport} variant="outline" className={className} disabled={trainees.length === 0}>
      <Download aria-hidden="true" />
      ייצוא לאקסל
    </Button>
  );
  return (
    <>
      <TopBarActions>{button(TOP_BAR_WIDE_CLASS)}</TopBarActions>
      {button("h-11 w-full rounded-xl font-bold lg:hidden")}
    </>
  );
}

function formatDateForFilename(date: Date): string {
  return date.toISOString().split("T")[0];
}
