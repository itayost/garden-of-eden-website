import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getBranchScopeAction, verifyAdminOrTrainer } from "@/lib/actions/shared";
import type { BranchScope } from "@/lib/branches/branch-scope";
import { allowedBranches } from "@/lib/branches/resolve-branch";
import { createAdminClient } from "@/lib/supabase/admin";
import { LIST_CARD_CLASS, LIST_EMPTY_CLASS } from "@/components/admin/lists/list-styles";
import { Button } from "@/components/ui/button";
import { getIsraelTime } from "@/lib/utils/israel-time";
import { israelToday } from "@/lib/utils/tasks";
import { cn } from "@/lib/utils";
import { isValidUUID } from "@/lib/validations/common";
import { listActiveBranchOptionsAction } from "@/features/branches/lib/actions/list-branches";
import { listReportSettingsAction } from "@/features/weekly-reports/lib/actions/settings-load";
import { loadQueue, loadReportDetail, queueWeeks, type ReportDetail } from "@/features/weekly-reports/lib/queries/queue";
import { reportInScope } from "@/features/weekly-reports/lib/queries/report-scope";
import {
  filterRows,
  nextReportId,
  pickFilter,
  pickWeek,
  queueHref,
  weekChoices,
  type QueueFilter,
} from "@/features/weekly-reports/lib/queue-view";
import { approvalSendLabel, lastCompletedWeekStart } from "@/features/weekly-reports/lib/report-week";
import { ApproveAllButton } from "@/features/weekly-reports/components/admin/ApproveAllButton";
import { QueueControls } from "@/features/weekly-reports/components/admin/QueueControls";
import { QueueFilters } from "@/features/weekly-reports/components/admin/QueueFilters";
import { QueueList } from "@/features/weekly-reports/components/admin/QueueList";
import { ReaderPane } from "@/features/weekly-reports/components/admin/ReaderPane";
import { ReportReader } from "@/features/weekly-reports/components/admin/ReportReader";
import { ReportSettingsCard } from "@/features/weekly-reports/components/admin/ReportSettingsCard";
import { WeekStatus } from "@/features/weekly-reports/components/admin/WeekStatus";
import { ProposalQueue } from "@/features/goal-proposals/components/ProposalQueue";
import { loadOpenProposals } from "@/features/goal-proposals/lib/queries/views";

export const metadata: Metadata = { title: "דוחות שבועיים | Garden of Eden" };

/** כתיבה מחדש and בן / בת call the model from a server action of this page. */
export const maxDuration = 120;

const EMPTY_TEXT: Record<QueueFilter, string> = {
  todo: "אין דוחות שמחכים לטיפול",
  approved: "אין דוחות מאושרים שמחכים לשליחה",
  sent: "עוד לא נשלחו דוחות השבוע",
  missed_you: "אין הודעות התגעגענו השבוע",
  absent: "אין מתאמנים שלא הגיעו 3 שבועות",
  proposals: "אין הצעות יעד פתוחות",
};

interface PageProps {
  searchParams: Promise<{ week?: string; branch?: string; tab?: string; report?: string }>;
}

/**
 * The report in ?report=, only when the caller may see it: its row is in a
 * branch of theirs and its Trainee is in their scope, the rule every action
 * checks again.
 */
async function visibleReport(id: string | undefined, scope: BranchScope): Promise<ReportDetail | null> {
  if (!id || !isValidUUID(id)) return null;
  const report = await loadReportDetail(createAdminClient(), id);
  // The absent list has no report: its rows link to the trainee page.
  if (report === null || report.kind === "absent") return null;
  return (await reportInScope(scope, report)) ? report : null;
}

export default async function WeeklyReportsPage({ searchParams }: PageProps) {
  const { error, profile } = await verifyAdminOrTrainer();
  if (error) redirect("/admin");
  const isAdmin = profile!.role === "admin";
  const scopeResult = await getBranchScopeAction();
  if ("error" in scopeResult) redirect("/admin");
  const { scope } = scopeResult.data;

  const params = await searchParams;
  const db = createAdminClient();
  const current = lastCompletedWeekStart(israelToday());
  const week = pickWeek(params.week, current);
  const [allBranches, storedWeeks] = await Promise.all([listActiveBranchOptionsAction(), queueWeeks(db)]);
  const branches = allowedBranches(scope, allBranches);
  const branch = branches.some((b) => b.id === params.branch) ? params.branch : undefined;

  // A failed read throws on purpose: the admin error page, not an empty queue.
  const scopeBranchIds = scope.kind === "all" ? null : scope.ids;
  const [queue, proposals, report, settings] = await Promise.all([
    loadQueue(db, { weekStart: week, scopeBranchIds, filterBranchId: branch }),
    loadOpenProposals(db, { scopeBranchIds, filterBranchId: branch }),
    visibleReport(params.report, scope),
    isAdmin ? listReportSettingsAction() : Promise.resolve(null),
  ]);
  // The proposals are of every week, so they count in their filter only.
  const counts = { ...queue.counts, proposals: proposals.length };
  const filter = pickFilter(params.tab, counts);
  const rows = filterRows(queue.rows, filter);
  const approvable = rows.filter((row) => row.tab === "pending" && row.writtenAt !== null).length;
  const location = { week, branch, tab: filter };
  const at = report ? rows.findIndex((row) => row.id === report.id) : -1;
  const firstOpenable = rows.find((row) => row.kind !== "absent");
  const sendTiming = approvalSendLabel(getIsraelTime(new Date()));
  const showBranch = branches.length > 1 && !branch;
  // On a phone an open report takes the place of everything above and beside it.
  const reading = report !== null && filter !== "proposals" && filter !== "absent";
  const approveAll = (className: string) =>
    filter === "todo" && approvable > 0 ? (
      <ApproveAllButton weekStart={week} branchId={branch} count={approvable} sendTiming={sendTiming} className={className} />
    ) : null;

  return (
    <div className="space-y-4">
      <h1 className="sr-only">דוחות שבועיים</h1>
      <div className={cn("space-y-4", reading && "max-lg:hidden")}>
        <div className="flex items-center gap-2">
          <QueueControls
            weeks={weekChoices([...storedWeeks, week], current)}
            week={week}
            current={current}
            branches={branches.length > 1 ? branches : []}
            branch={branch}
          />
          {settings && "success" in settings && <ReportSettingsCard settings={settings.data} />}
          {approveAll("ms-auto hidden lg:inline-flex lg:h-10")}
        </div>
        <WeekStatus counts={queue.counts} sendTiming={sendTiming} />
        <QueueFilters active={filter} counts={counts} location={{ week, branch }} />
      </div>

      {filter === "proposals" ? (
        <section className="space-y-4" aria-label="הצעות יעד">
          <p className="text-sm text-muted-foreground">הצעות פתוחות מכל המבדקים, לא לפי שבוע</p>
          <ProposalQueue proposals={proposals} emptyText={EMPTY_TEXT.proposals} />
        </section>
      ) : filter === "absent" ? (
        <QueueList rows={rows} location={location} selectedId={null} showBranch={showBranch} emptyText={EMPTY_TEXT.absent} />
      ) : (
        <div className="items-start gap-5 lg:grid lg:grid-cols-[350px_minmax(0,1fr)]">
          <div className={cn("space-y-3", reading && "max-lg:hidden")}>
            <QueueList
              rows={rows}
              location={location}
              selectedId={report?.id ?? null}
              showBranch={showBranch}
              emptyText={EMPTY_TEXT[filter]}
            />
            {approveAll("w-full lg:hidden")}
          </div>
          <ReaderPane reportId={report?.id ?? null} closeHref={queueHref(location)}>
            {report ? (
              <ReportReader
                key={`${report.id}:${report.version}`}
                report={report}
                location={location}
                nextId={nextReportId(rows, report.id)}
                position={at === -1 ? null : { index: at, total: rows.length }}
              />
            ) : (
              <div className={cn(LIST_CARD_CLASS, LIST_EMPTY_CLASS, "space-y-4")}>
                <p>בחרו דוח מהרשימה כדי לקרוא אותו כאן.</p>
                {firstOpenable && (
                  <Button asChild size="tap" className="font-bold">
                    <Link href={queueHref({ ...location, report: firstOpenable.id })} replace scroll={false}>
                      להתחיל מהראשון
                    </Link>
                  </Button>
                )}
              </div>
            )}
          </ReaderPane>
        </div>
      )}
    </div>
  );
}
