import type { ReactNode } from "react";
import type { IncomeReport } from "../lib/income";
import { Money } from "./Money";

/** The report in one card: the net, and what it is made of. */
export function IncomeTotals({ report, isToday }: { report: IncomeReport; isToday: boolean }) {
  const { arbox } = report;
  const arboxNotes = [
    arbox.unknownCount > 0 && `${arbox.unknownCount} ללא סכום`,
    arbox.undoneCount > 0 && `${arbox.undoneCount} בוטלו או הוחזרו`,
  ].filter(Boolean);
  const title = report.from !== report.to ? "נטו בטווח" : isToday ? "נטו היום" : "נטו ביום";

  return (
    <section
      aria-label="סיכום"
      className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 rounded-2xl border border-forest/10 bg-card p-4 lg:px-6 lg:py-5"
    >
      <div>
        <p className="text-sm text-muted-foreground">{title}</p>
        <Money amount={report.net} className="block text-[40px] font-extrabold leading-tight lg:text-[44px]" />
      </div>
      <dl className="flex flex-wrap items-start gap-x-8 gap-y-3 lg:gap-x-11">
        <Total label="התקבל">
          <Money amount={report.received} />
        </Total>
        <Total label="הוחזר">
          <Money amount={report.refunds} className={report.refunds > 0 ? "text-destructive" : undefined} />
        </Total>
        {arbox.entries.length > 0 && (
          <Total label="נמכר ב-Arbox, מחוץ לסכום" note={arboxNotes.join(" · ")}>
            <Money amount={arbox.total} />
          </Total>
        )}
      </dl>
    </section>
  );
}

function Total({ label, note, children }: { label: string; note?: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-lg font-bold lg:text-xl">{children}</dd>
      {note && <dd className="text-[13px] text-muted-foreground">{note}</dd>}
    </div>
  );
}
