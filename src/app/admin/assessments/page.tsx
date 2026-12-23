import type { Metadata } from "next";
import { AssessmentsMonthView } from "@/components/admin/assessments/AssessmentsMonthView";
import { AssessmentsTable } from "@/components/admin/assessments/AssessmentsTable";
import { monthFromParams } from "@/features/player-assessments/lib/month-param";
import { getAssessmentsPaginated } from "@/lib/actions/admin-assessments-list";
import { getAssessmentsByMonth } from "@/lib/actions/admin-assessments-month";
import { listActiveBranchOptionsAction } from "@/features/branches/lib/actions/list-branches";
import { verifyAdminOrTrainer } from "@/lib/actions/shared";
import { israelToday } from "@/lib/utils/tasks";
import { ASSESSMENT_SECTIONS } from "@/types/assessment";

export const metadata: Metadata = {
  title: "ניהול מבדקים | Garden of Eden",
};

const PAGE_SIZE = 20;

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/**
 * Two views: this month's assessments (what opens) and every trainee
 * (`?view=all`). The server answers the first page of whatever the address
 * asks for; the views read the rest through the same actions.
 */
export default async function AdminAssessmentsPage({ searchParams }: PageProps) {
  const [params, { profile }] = await Promise.all([searchParams, verifyAdminOrTrainer()]);
  /** A filter's value, nothing for "all". */
  const filter = (key: string) => {
    const value = params[key];
    return typeof value === "string" && value !== "" && value !== "all" ? value : undefined;
  };
  const number = (key: string) => {
    const value = Number(filter(key));
    return Number.isInteger(value) ? value : null;
  };
  const shared = {
    page: 0,
    pageSize: PAGE_SIZE,
    search: filter("q"),
    ageGroupId: filter("age"),
    branchId: filter("branch"),
  };
  const today = israelToday();
  // Only admins pick a branch; a trainer's list is already scoped.
  const branchesRead = profile?.role === "admin" ? listActiveBranchOptionsAction() : Promise.resolve([]);

  if (params.view === "all") {
    const [branches, initialData] = await Promise.all([
      branchesRead,
      getAssessmentsPaginated({
        ...shared,
        position: filter("position"),
        test: ASSESSMENT_SECTIONS.find((section) => section.key === filter("test"))?.key,
      }),
    ]);
    return (
      <>
        <h1 className="sr-only">מבדקים</h1>
        <AssessmentsTable today={today} branches={branches} initialData={initialData} />
      </>
    );
  }

  const status = filter("astatus");
  const [branches, monthData] = await Promise.all([
    branchesRead,
    getAssessmentsByMonth({
      ...shared,
      ...monthFromParams(number("month"), number("year"), today),
      statusFilter: status === "full" || status === "partial" || status === "none" ? status : "all",
    }),
  ]);
  return (
    <>
      <h1 className="sr-only">מבדקים</h1>
      <AssessmentsMonthView today={today} branches={branches} initialData={monthData.error ? null : monthData} />
    </>
  );
}
