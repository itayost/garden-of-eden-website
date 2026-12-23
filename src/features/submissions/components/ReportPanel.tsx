import Link from "next/link";
import { Check, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { israelClock, israelDateStr } from "@/lib/utils/israel-time";
import { shortDate, shortDateYear } from "@/lib/utils/iso-date";
import type { TrainerShiftReport } from "@/types/database";
import { reportView } from "../lib/report-view";
import { PanelHeader } from "./PanelHeader";

function filedAt(report: TrainerShiftReport): string {
  if (!report.submitted_at) return "";
  const day = israelDateStr(report.submitted_at);
  const time = israelClock(report.submitted_at);
  return day === report.report_date ? `הוגש ב-${time}` : `הוגש ב-${shortDateYear(day)} בשעה ${time}`;
}

/** A coach's shift report: only what was reported, and one line for the rest. */
export function ReportPanel({
  report,
  names,
  editable,
  actions,
}: {
  report: TrainerShiftReport;
  names: Readonly<Record<string, string>>;
  editable: boolean;
  actions?: React.ReactNode;
}) {
  const { sections, quiet, facilityOk } = reportView(report);
  const rest = [
    facilityOk && "המתקן נשאר נקי.",
    quiet.length > 0 && `אין מה לדווח: ${quiet.join(", ")}.`,
  ].filter(Boolean);
  return (
    <article>
      <PanelHeader
        title={`${report.trainer_name}, ${shortDate(report.report_date)}`}
        subtitle={filedAt(report)}
        actions={
          <div className="flex shrink-0 items-center gap-2">
            {editable && (
              <Button asChild variant="outline" className="h-11 rounded-xl font-bold lg:h-10">
                <Link href={`/admin/end-of-shift?date=${report.report_date}`}>
                  <Pencil aria-hidden="true" />
                  עריכה
                </Link>
              </Button>
            )}
            {actions}
          </div>
        }
      />
      <div className="mt-4 divide-y divide-forest/10 border-t border-forest/10">
        {sections.map((section) => (
          <section key={section.title} className="py-3.5">
            <h3 className={cn("text-[13.5px] font-bold", section.attention ? "text-attention-ink" : "text-muted-foreground")}>
              {section.title}
            </h3>
            <ul className="mt-1 space-y-1 text-[15px]">
              {section.lines.map((line, index) => (
                <li key={line.traineeId ?? `shared-${index}`} className="whitespace-pre-line break-words">
                  {line.traineeId && (
                    <Link
                      href={`/admin/users/${line.traineeId}`}
                      className="font-bold underline-offset-4 hover:underline"
                    >
                      {names[line.traineeId] ?? "מתאמן שנמחק"}
                    </Link>
                  )}
                  {line.traineeId && line.text && ": "}
                  {line.text ?? (line.traineeId ? null : "דווח, בלי פירוט")}
                </li>
              ))}
              {section.lines.length === 0 && <li>דווח, בלי פירוט</li>}
            </ul>
          </section>
        ))}
        {rest.length > 0 && (
          <p className="flex gap-2.5 pt-3.5 text-[13.5px] text-muted-foreground">
            <Check className="mt-0.5 size-4 shrink-0 text-done-ink" aria-hidden="true" />
            {rest.join(" ")}
          </p>
        )}
      </div>
    </article>
  );
}
