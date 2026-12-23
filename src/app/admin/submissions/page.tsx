import { redirect } from "next/navigation";
import { listActiveBranchOptionsAction } from "@/features/branches/lib/actions/list-branches";
import { SubmissionsScreen } from "@/features/submissions/components/SubmissionsScreen";
import { getSubmissionsAction } from "@/features/submissions/lib/actions/submissions";
import { SUBMISSIONS_PAGE_SIZE } from "@/features/submissions/lib/types";
import { getBranchScopeAction } from "@/lib/actions/shared";
import { israelToday } from "@/lib/utils/tasks";

interface AdminSubmissionsPageProps {
  searchParams: Promise<{ branch?: string }>;
}

export default async function AdminSubmissionsPage({ searchParams }: AdminSubmissionsPageProps) {
  const { branch } = await searchParams;

  // Trainers see forms from their branches only (none without a branch).
  // Admins get a branch filter that narrows the same way.
  const scopeResult = await getBranchScopeAction();
  // A failed scope read must not widen a trainer's view to the whole academy.
  if ("error" in scopeResult) redirect("/dashboard");

  const first = { page: 0, pageSize: SUBMISSIONS_PAGE_SIZE, branchId: branch };
  const [branches, preWorkout, postWorkout, nutrition, shiftReports, mental] = await Promise.all([
    scopeResult.data.scope.kind === "all" ? listActiveBranchOptionsAction() : [],
    getSubmissionsAction("pre-workout", first),
    getSubmissionsAction("post-workout", first),
    getSubmissionsAction("nutrition", first),
    getSubmissionsAction("shift-reports", first),
    getSubmissionsAction("mental", first),
  ]);

  return (
    <SubmissionsScreen
      firstPages={{
        "pre-workout": preWorkout,
        "post-workout": postWorkout,
        nutrition,
        "shift-reports": shiftReports,
        mental,
      }}
      branches={branches}
      branchId={branch}
      today={israelToday()}
    />
  );
}
