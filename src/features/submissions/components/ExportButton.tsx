"use client";

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { exportSubmissionsAction } from "../lib/actions/submissions";
import { TAB_LABELS, type SubmissionTab } from "../lib/kinds";
import type { SubmissionFilters } from "../lib/types";

function download(text: string, name: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8;" }));
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
}

/** Every form the filters match, not only the page on screen. */
export function ExportButton({
  tab,
  filters,
  total,
  today,
  className,
}: {
  tab: SubmissionTab;
  filters: SubmissionFilters;
  total: number;
  today: string;
  className?: string;
}) {
  const [busy, setBusy] = useState(false);
  const what = tab === "shift-reports" ? "דוחות" : "שאלונים";

  const run = async () => {
    setBusy(true);
    try {
      const text = await exportSubmissionsAction(tab, filters);
      if (text === null) throw new Error("export read failed");
      download(text, `${what} ${TAB_LABELS[tab]} ${today}.csv`);
    } catch (error) {
      console.error("Submissions export failed:", error);
      toast.error("הייצוא נכשל, נסו שוב");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      disabled={busy || total === 0}
      onClick={run}
      className={cn("h-11 rounded-xl font-bold lg:h-10", className)}
    >
      {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Download aria-hidden="true" />}
      ייצוא {total} {what}
    </Button>
  );
}
