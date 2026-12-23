import { redirect } from "next/navigation";
import { ReportEditor } from "@/features/player-report/components/ReportEditor";
import { getReportData } from "@/features/player-report/lib/actions";
import { verifyAdminOrTrainer } from "@/lib/actions/shared";
import { addDays } from "@/lib/utils/iso-date";
import { israelToday } from "@/lib/utils/tasks";
import { isValidUUID } from "@/lib/validations/common";

/** The summary opens on the last three months. */
const DEFAULT_DAYS = 90;

interface PageProps {
  params: Promise<{ userId: string }>;
}

export default async function GenerateReportPage({ params }: PageProps) {
  const { userId } = await params;

  const auth = await verifyAdminOrTrainer();
  if (auth.error) {
    redirect("/auth/login");
  }

  if (!isValidUUID(userId)) {
    redirect("/admin/users");
  }

  const toDate = israelToday();
  const fromDate = addDays(toDate, -DEFAULT_DAYS);
  const { data, error } = await getReportData(userId, fromDate, toDate);

  if (error || !data) {
    redirect("/admin/users");
  }

  return <ReportEditor initialData={data} userId={userId} initialFromDate={fromDate} initialToDate={toDate} />;
}
