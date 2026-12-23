import Link from "next/link";
import { ArrowLeftRight, Banknote, CreditCard, Gift, ScrollText, Smartphone, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { CARD_LINK_CLASS } from "@/features/player-page/components/PlayerCard";
import { dayMovesLabel, INCOME_METHOD_LABEL, namedDay, paymentsLabel } from "../lib/format";
import type { IncomeMethod, IncomeReport } from "../lib/income";
import { Money } from "./Money";
import { SummarySection } from "./SummarySection";

const METHOD_ICON: Record<IncomeMethod, LucideIcon> = {
  cash: Banknote,
  card: CreditCard,
  bit: Smartphone,
  transfer: ArrowLeftRight,
  check: ScrollText,
  free: Gift,
};

const counted = (count: number, one: string, many: string) => (count === 1 ? one : `${count} ${many}`);

interface IncomeBreakdownProps {
  report: IncomeReport;
  dayHref: (day: string) => string;
}

/**
 * The income by day, by method and by branch: three cards of the side column
 * on a computer (the methods first), one card of closed rows on a phone.
 */
export function IncomeBreakdown({ report, dayHref }: IncomeBreakdownProps) {
  // A range lists its days with any money in or out, newest first; a single day needs no list.
  const activeDays =
    report.from === report.to ? [] : report.days.filter((d) => d.count > 0 || d.refunds > 0).toReversed();

  return (
    <div className="max-lg:rounded-2xl max-lg:border max-lg:border-forest/10 max-lg:bg-card max-lg:px-4 lg:contents">
      {activeDays.length > 0 && (
        <SummarySection
          title="לפי ימים"
          meta="נטו, אחרי החזרים"
          phoneMeta={counted(activeDays.length, "יום אחד עם תנועה", "ימים עם תנועה")}
          className="lg:order-2"
        >
          <ul className="divide-y divide-forest/10 text-sm">
            {activeDays.map((d) => (
              <li key={d.day} className="flex items-center justify-between gap-3 lg:py-1">
                <span className="flex flex-wrap items-center gap-x-2">
                  <Link href={dayHref(d.day)} className={CARD_LINK_CLASS}>
                    {namedDay(d.day)}
                  </Link>
                  <span className="text-[13px] text-muted-foreground">
                    {dayMovesLabel(d.count, report.refundRows.filter((r) => r.day === d.day).length)}
                  </span>
                </span>
                <Money amount={d.net} className="font-bold" />
              </li>
            ))}
          </ul>
        </SummarySection>
      )}

      <SummarySection
        title="לפי אמצעי תשלום"
        meta="לפני החזרים"
        phoneMeta={counted(report.byMethod.length, "אמצעי אחד", "אמצעים")}
        className="lg:order-1"
      >
        <MethodList report={report} />
      </SummarySection>

      <SummarySection
        title="לפי סניף"
        meta="לפני החזרים"
        phoneMeta={counted(report.byBranch.length, "סניף אחד", "סניפים")}
        className="lg:order-3"
      >
        {report.byBranch.length === 0 ? (
          <NoPayments />
        ) : (
          <ul className="divide-y divide-forest/10 text-sm">
            {report.byBranch.map((b) => (
              <li key={b.branchId} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                <span>
                  {b.branchName} <span className="text-[13px] text-muted-foreground">{paymentsLabel(b.count)}</span>
                </span>
                <Money amount={b.total} className="font-bold" />
              </li>
            ))}
          </ul>
        )}
      </SummarySection>
    </div>
  );
}

function MethodList({ report }: { report: IncomeReport }) {
  if (report.byMethod.length === 0) return <NoPayments />;
  const max = Math.max(1, ...report.byMethod.map((m) => m.total));
  const methods = report.byMethod.toSorted((a, b) => b.total - a.total);

  return (
    <ul className="space-y-2.5 text-sm">
      {methods.map((m) => {
        const Icon = METHOD_ICON[m.method];
        return (
          <li key={m.method}>
            <div className="grid grid-cols-[7.5rem_minmax(0,1fr)_4.75rem] items-center gap-3">
              <span className="flex items-center gap-1.5 whitespace-nowrap">
                <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                {INCOME_METHOD_LABEL[m.method]}
                <span className="text-[13px] text-muted-foreground tabular-nums">{m.count}</span>
              </span>
              <span className={cn("h-2 rounded-full", m.method !== "free" && "bg-forest/10")}>
                {m.method !== "free" && (
                  <span
                    className="block h-full rounded-full bg-forest"
                    style={{ inlineSize: `${(m.total / max) * 100}%` }}
                  />
                )}
              </span>
              <Money amount={m.total} className="font-bold" />
            </div>
            {m.method === "card" && report.installmentsIls > 0 && (
              <p className="ps-[22px] text-[13px] text-muted-foreground">
                מתוכם <Money amount={report.installmentsIls} /> בתשלומים
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}

const NoPayments = () => <p className="text-sm text-muted-foreground">אין תשלומים בטווח</p>;
