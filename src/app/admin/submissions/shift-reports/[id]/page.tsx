import { notFound, redirect } from "next/navigation";
import { BackLink } from "@/components/admin/lists/BackLink";
import { LIST_CARD_CLASS } from "@/components/admin/lists/list-styles";
import { ReportPanel } from "@/features/submissions/components/ReportPanel";
import { mayEditReport } from "@/features/submissions/lib/entries";
import { shiftReportById, traineeNamesOf } from "@/features/submissions/lib/queries/shift-reports";
import { verifyAdminOrTrainer } from "@/lib/actions/shared/verify-admin";
import { cn } from "@/lib/utils";
import { israelToday } from "@/lib/utils/tasks";
import { isValidUUID } from "@/lib/utils/uuid";

interface ShiftReportPageProps {
  params: Promise<{ id: string }>;
}

/** One shift report by its own address; the submissions list opens the same panel beside itself. */
export default async function ShiftReportPage({ params }: ShiftReportPageProps) {
  const { id } = await params;
  if (!isValidUUID(id)) notFound();

  const { error, user } = await verifyAdminOrTrainer();
  if (error) redirect("/dashboard");

  const report = await shiftReportById(id);
  if (!report) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-2">
      <h1 className="sr-only">דוח משמרת</h1>
      <BackLink href="/admin/submissions?tab=shift-reports">כל הדוחות</BackLink>
      <div className={cn(LIST_CARD_CLASS, "p-4 lg:p-6")}>
        <ReportPanel
          report={report}
          names={await traineeNamesOf([report])}
          editable={mayEditReport(report, user!.id, israelToday())}
        />
      </div>
    </div>
  );
}
