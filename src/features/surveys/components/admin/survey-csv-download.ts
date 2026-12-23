import { toast } from "sonner";

import { csvDownloadText } from "../../lib/csv";

/** Downloads every Response in view as a CSV file with a byte order mark for Hebrew in Excel. */
export function downloadSurveyCsv(rows: Record<string, string>[], fileName: string): void {
  if (rows.length === 0) {
    toast.error("אין נתונים לייצוא");
    return;
  }
  const blob = new Blob([csvDownloadText(rows)], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(link.href);
  toast.success(rows.length === 1 ? "יוצאה תשובה אחת" : `יוצאו ${rows.length} תשובות`);
}
