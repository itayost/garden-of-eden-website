import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { verifyAdmin } from "@/lib/actions/shared";
import { israelToday } from "@/lib/utils/tasks";
import { BranchUrlFilter } from "@/features/branches/components/BranchUrlFilter";
import { loadFinanceBranches, loadIncomeReport } from "@/features/finance/lib/queries";
import { parseBranchParam, parseRange, MAX_RANGE_DAYS } from "@/features/finance/lib/range";
import { RangeControl } from "@/features/finance/components/RangeControl";
import { IncomeReportView } from "@/features/finance/components/IncomeReportView";

export const metadata: Metadata = { title: "הכנסות | Garden of Eden" };

interface PageProps {
  searchParams: Promise<{ range?: string; from?: string; to?: string; branch?: string }>;
}

export default async function FinanceIncomePage({ searchParams }: PageProps) {
  const { error } = await verifyAdmin();
  if (error) redirect("/admin");

  const params = await searchParams;
  const today = israelToday();
  const range = parseRange(params, today);
  const branches = await loadFinanceBranches();
  const branchId = parseBranchParam(params.branch, branches.selling.map((b) => b.id));
  const result = await loadIncomeReport(range, branchId);

  const dayHref = (day: string) => {
    const query = new URLSearchParams({ range: "custom", from: day, to: day, ...(branchId ? { branch: branchId } : {}) });
    return `/admin/finance?${query.toString()}`;
  };

  return (
    <div className="space-y-4 lg:space-y-5">
      <h1 className="sr-only">הכנסות</h1>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <RangeControl key={`${range.preset}:${range.from}:${range.to}`} range={range} />
        {branches.selling.length > 1 && (
          <BranchUrlFilter
            branches={branches.selling}
            className="ms-auto w-auto min-w-36 rounded-xl border-forest/15 bg-card shadow-none data-[size=default]:h-11 lg:data-[size=default]:h-10"
          />
        )}
      </div>

      {range.clipped && (
        <p className="text-sm font-medium text-attention-ink">
          הטווח ארוך מ-{MAX_RANGE_DAYS} ימים, ולכן מוצגים רק {MAX_RANGE_DAYS} הימים האחרונים שבו
        </p>
      )}

      {result.success ? (
        <IncomeReportView
          report={result.data}
          dayHref={dayHref}
          isToday={range.from === range.to && range.to === today}
        />
      ) : (
        <div role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 p-5 text-destructive">
          {result.error}
        </div>
      )}

      {branches.notSelling.length > 0 && (
        <p className="text-[13px] text-muted-foreground">
          {branches.notSelling.map((b) => b.nameHe).join(", ")} מנוהל ב-Arbox ולכן לא מופיע כאן. המעקב שלו ב
          <Link href="/admin/retention" className="font-medium underline underline-offset-4">
            שימור לקוחות
          </Link>
          .
        </p>
      )}
    </div>
  );
}
