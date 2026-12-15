import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { getBranchScopeAction, verifyAdminOrTrainer } from "@/lib/actions/shared";
import { createAdminClient } from "@/lib/supabase/admin";
import { cn } from "@/lib/utils";
import { israelToday } from "@/lib/utils/tasks";
import { isValidUUID } from "@/lib/validations/common";
import { DeliveryPanel } from "@/features/weekly-reports/components/admin/Delivery";
import { ReportStoryDeck } from "@/features/weekly-reports/components/report/ReportStory";
import { loadReportHeader } from "@/features/weekly-reports/lib/queries/queue";
import { reportInScope } from "@/features/weekly-reports/lib/queries/report-scope";
import { loadReportPreview } from "@/features/weekly-reports/lib/queries/report-page-view";
import {
  knownFilter,
  pickAudience,
  queueHref,
  storyHref,
} from "@/features/weekly-reports/lib/queue-view";
import type { ReportAudience } from "@/features/weekly-reports/lib/report-token";
import { reportWeekLabel } from "@/features/weekly-reports/lib/report-week";

export const metadata: Metadata = { title: "תצוגת הסטורי | דוחות שבועיים" };

const AUDIENCES: readonly { audience: ReportAudience; label: string }[] = [
  { audience: "player", label: "לשחקן" },
  { audience: "parent", label: "להורה" },
];

interface PageProps {
  params: Promise<{ reportId: string }>;
  searchParams: Promise<{ for?: string; branch?: string; tab?: string }>;
}

/**
 * A Weekly report's story as the player or the parent gets it, for staff
 * before they approve it and after it was sent: the same cards the report
 * link opens, built from the saved text. Nothing is sent from here and no
 * open is stamped. Only a report in the caller's scope opens (the queue's
 * rule: the row's branches and the Trainee now), anything else is a 404.
 */
export default async function WeeklyReportStoryPage({ params, searchParams }: PageProps) {
  const { error } = await verifyAdminOrTrainer();
  if (error) redirect("/admin");
  const scopeResult = await getBranchScopeAction();
  if ("error" in scopeResult) redirect("/admin");

  const [{ reportId }, query] = await Promise.all([params, searchParams]);
  if (!isValidUUID(reportId)) notFound();
  const db = createAdminClient();
  const header = await loadReportHeader(db, reportId);
  if (header === null || header.kind !== "report") notFound();

  // The preview writes nothing, so it is read beside the scope check and dropped on a refusal.
  const audience = pickAudience(query.for);
  const [inScope, view] = await Promise.all([
    reportInScope(scopeResult.data.scope, header),
    loadReportPreview(db, reportId, audience, israelToday()),
  ]);
  if (!inScope) notFound();

  const location = {
    branch: query.branch && isValidUUID(query.branch) ? query.branch : undefined,
    tab: knownFilter(query.tab),
  };
  const backHref = queueHref({ week: header.weekStart, ...location, report: reportId });

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-start gap-3">
        <Link
          href={backHref}
          className="mt-1 rounded-md p-1 text-muted-foreground hover:text-foreground"
          aria-label="חזרה לדוח"
        >
          <ArrowRight className="size-5" aria-hidden="true" />
        </Link>
        <div className="min-w-0 flex-1 space-y-0.5">
          <h1 className="text-xl font-bold sm:text-2xl">איך הסטורי {header.status === "sent" ? "נראה" : "ייראה"}</h1>
          <p className="text-sm text-muted-foreground">
            {header.fullName} · שבוע {reportWeekLabel(header.weekStart)}
          </p>
        </div>
        <nav aria-label="למי" className="flex gap-1 rounded-lg bg-muted p-1">
          {AUDIENCES.map((option) => (
            <Link
              key={option.audience}
              href={storyHref(reportId, option.audience, location)}
              replace
              aria-current={option.audience === audience ? "page" : undefined}
              className={cn(
                "rounded-md px-3 py-1 text-sm font-medium",
                option.audience === audience ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {option.label}
            </Link>
          ))}
        </nav>
      </header>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:items-start">
        <div className="space-y-3">
          {header.delivery && <DeliveryPanel delivery={header.delivery} sentAt={header.sentAt} />}
          <p className="text-xs text-muted-foreground">
            תצוגה בלבד: שום דבר לא נשלח מהמסך הזה והפתיחה לא נרשמת. הסטורי נבנה מהטקסט השמור, כך ששינויים שלא נשמרו לא
            מופיעים כאן.
          </p>
        </div>
        {view ? (
          <div className="overflow-hidden rounded-xl bg-paper sm:bg-[#e8e8e0] sm:py-6">
            {/* Under the admin bar and this header, a phone gets the screen that is left, not a full one. */}
            <ReportStoryDeck key={audience} view={view} className="h-[calc(100svh-11rem)] min-h-[32rem]" />
          </div>
        ) : (
          <p className="rounded-lg border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
            {audience === "parent" ? "הטקסט להורה" : "הטקסט לשחקן"} עוד לא נכתב
          </p>
        )}
      </div>
    </div>
  );
}
