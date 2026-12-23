import { isEditableReportDate } from "@/lib/shift-report/report-date";
import { israelClock, israelDateStr } from "@/lib/utils/israel-time";
import { shortDate } from "@/lib/utils/iso-date";
import type { TrainerShiftReport } from "@/types/database";
import { formView, type FormView, type RowLine } from "./form-view";
import type { FormKind, FormRows } from "./kinds";
import { reportLines } from "./report-view";

/** A form or a shift report as the submissions screen lists and opens it. */
export interface Entry {
  id: string;
  name: string;
  /** "22.12"; null when no date was stored. */
  day: string | null;
  /** "16:20"; null for a shift report, which is about a day. */
  time: string | null;
  lines: RowLine[];
  open:
    | { kind: "form"; view: FormView }
    | { kind: "report"; report: TrainerShiftReport; names: Readonly<Record<string, string>>; editable: boolean };
}

export function formEntries<K extends FormKind>(kind: K, rows: readonly FormRows[K][], today: string): Entry[] {
  return rows.map((row) => {
    const view = formView(kind, row, today);
    return {
      id: view.id,
      name: view.name,
      day: view.submittedAt && shortDate(israelDateStr(view.submittedAt)),
      time: view.submittedAt && israelClock(view.submittedAt),
      lines: view.lines,
      open: { kind: "form", view },
    };
  });
}

/** Only the coach who filed a report corrects it, and only inside the form's own days. */
export const mayEditReport = (report: TrainerShiftReport, viewerId: string, today: string) =>
  report.trainer_id === viewerId && isEditableReportDate(report.report_date, today);

export function reportEntries(
  reports: readonly TrainerShiftReport[],
  names: Readonly<Record<string, string>>,
  viewer: { id: string; today: string },
): Entry[] {
  return reports.map((report) => ({
    id: report.id,
    name: report.trainer_name,
    day: shortDate(report.report_date),
    time: null,
    lines: reportLines(report),
    open: { kind: "report", report, names, editable: mayEditReport(report, viewer.id, viewer.today) },
  }));
}
