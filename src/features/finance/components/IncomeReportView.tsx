import type { IncomeReport } from "../lib/income";
import { IncomeBreakdown } from "./IncomeBreakdown";
import { IncomeLedger } from "./IncomeLedger";
import { IncomeTotals } from "./IncomeTotals";
import { StaffCashUpCard } from "./StaffCashUpCard";

interface IncomeReportViewProps {
  report: IncomeReport;
  dayHref: (day: string) => string;
  isToday: boolean;
}

/**
 * The report under its range: the totals, then the rows with the cash-up and
 * the breakdowns beside them. On a narrow computer screen they go under the
 * rows; on a phone they come first.
 */
export function IncomeReportView({ report, dayHref, isToday }: IncomeReportViewProps) {
  const { from, to, payments, refundRows, arbox } = report;
  return (
    <>
      <IncomeTotals report={report} isToday={isToday} />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_330px] xl:items-start xl:gap-5">
        <aside aria-label="קופה ופילוחים" className="grid min-w-0 items-start gap-4 lg:max-xl:order-last lg:max-xl:grid-cols-2 xl:col-start-2 xl:row-start-1 xl:gap-5">
          <StaffCashUpCard staff={report.staff} />
          <IncomeBreakdown report={report} dayHref={dayHref} />
        </aside>
        <div className="min-w-0 space-y-3 xl:col-start-1 xl:row-start-1">
          <IncomeLedger report={{ from, to, payments, refundRows, arbox }} />
          <p className="max-w-[65ch] text-[13px] text-muted-foreground">
            תשלום כרטיס שהושלם בבדיקה מול פלאקארד נרשם ביום הבדיקה. תשלום כרטיס בתשלומים נספר במלואו ביום החיוב.
          </p>
        </div>
      </div>
    </>
  );
}
