import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Users } from "lucide-react";
import { UserDataTable } from "@/components/admin/users/UserDataTable";
import { UserImportDialog } from "@/components/admin/users/UserImportDialog";
import { UserExportButton } from "@/components/admin/users/UserExportButton";
import { ArboxSyncButton } from "@/components/admin/users/ArboxSyncButton";
import { createAdminClient } from "@/lib/supabase/admin";
import { newestFirst, readInChunks } from "@/lib/supabase/in-chunks";
import {
  branchNamesFor,
  loadAllBranches,
  loadBranchIdsByProfile,
  scopedProfileIds,
} from "@/features/branches/lib/memberships";
import {
  toBranchOption,
  USER_LIST_COLUMNS,
  type ProfileWithBranches,
  type UserListProfile,
} from "@/types/branches";
import { getBranchScopeAction } from "@/lib/actions/shared";
import { loadPlanStatusesForStaff } from "@/features/plans/lib/actions/staff-plan-badges";
import { listSellableProductsAction } from "@/features/plans/lib/actions/staff-payment";
import { NewTraineeSheet } from "@/features/plans/components/staff/NewTraineeSheet";
import { onlinePaymentsOpen } from "@/lib/payments/online-payments";
import { staffCardEntryOpen } from "@/lib/payments/staff-card-entry";
import { isMorningConfigured } from "@/lib/morning/config";
import { getCurrentProfile, getCurrentUser } from "@/lib/supabase/current-user";
import { loadWeekTallies } from "@/features/training-week/lib/context";
import { israelToday } from "@/lib/utils/tasks";

// The "סנכרון עם Arbox" action runs on this page and reads ~500 Arbox clients.
export const maxDuration = 300;

export const metadata: Metadata = {
  title: "ניהול משתמשים | Garden of Eden",
};

interface PageProps {
  searchParams: Promise<{
    q?: string;
    role?: string;
    status?: string;
    position?: string;
    branch?: string;
    deleted?: string;
  }>;
}

export default async function AdminUsersPage({ searchParams }: PageProps) {
  const supabase = await createClient();

  // Verify admin role before showing user list
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    redirect("/login");
  }

  const currentProfile = await getCurrentProfile();

  if (currentProfile?.role !== "admin" && currentProfile?.role !== "trainer") {
    redirect("/dashboard");
  }

  const isAdmin = currentProfile?.role === "admin";

  // Admins see everyone (including soft-deleted); the branch filter on the
  // table narrows client-side like the other filters. Trainers see trainees
  // in their branches only. The branch list, the sellable products and the
  // search params do not depend on the scope, so they load alongside it.
  const adminClient = createAdminClient();
  const [scopeResult, allBranches, sellable, params] = await Promise.all([
    getBranchScopeAction(),
    loadAllBranches(adminClient),
    listSellableProductsAction(),
    searchParams,
  ]);
  // A failed scope read must not widen a trainer's view to the whole academy.
  if ("error" in scopeResult) redirect("/dashboard");
  const scopedIds = isAdmin ? null : await scopedProfileIds(adminClient, scopeResult.data.scope);

  // A trainer's scope is every member of their branches, more ids than one
  // request URL holds: read a slice at a time. An empty scope is a real
  // answer and sends no request. Only the columns the list shows are read.
  const { data: users, error } = await readInChunks(scopedIds, "id", () => {
    const query = supabase.from("profiles").select(USER_LIST_COLUMNS).order("id");
    return isAdmin ? query : query.eq("role", "trainee");
  });

  if (error) {
    console.error("Failed to fetch users:", error);
  }

  const typedUsers = [...(users as UserListProfile[])].sort(newestFirst("created_at"));

  // Memberships through the service role: the page is gated above, and a
  // trainer cannot read other users' profile_branches rows through RLS.
  // The "השבוע" column (online track, stage 4) reads this week's online
  // workouts alongside.
  const [membershipMap, planBadges, weeks] = await Promise.all([
    loadBranchIdsByProfile(adminClient, typedUsers.map((u) => u.id)),
    loadPlanStatusesForStaff(
      typedUsers.filter((u) => u.role === "trainee").map((u) => u.id),
    ),
    loadWeekTallies(israelToday()),
  ]);
  const onlineBranchIds = allBranches.filter((b) => b.is_online).map((b) => b.id);
  // A trainee of an online branch with nothing this week gets an empty
  // tally ("לא נבנה"); a failed read leaves it unset (a dash).
  const weekOf = (user: UserListProfile, branchIds: readonly string[]) =>
    weeks && user.role === "trainee" && branchIds.some((id) => onlineBranchIds.includes(id))
      ? (weeks.get(user.id) ?? { built: 0, done: 0 })
      : undefined;
  // Inactive branches still resolve to a name so a deactivated branch is
  // shown on the users that keep it; pickers get active ones only.
  const allBranchOptions = allBranches.map(toBranchOption);
  const activeBranchOptions = allBranches.filter((b) => b.is_active).map(toBranchOption);

  const usersWithBranches: ProfileWithBranches[] = typedUsers.map((user) => {
    const branchIds = membershipMap.get(user.id) ?? [];
    return {
      ...user,
      branchIds,
      branchNames: branchNamesFor(branchIds, allBranchOptions),
      planBadge: planBadges[user.id],
      week: weekOf(user, branchIds),
    };
  });

  const activeUserCount = usersWithBranches.filter((u) => !u.deleted_at).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-extrabold leading-tight text-forest">
            {isAdmin ? "ניהול משתמשים" : "מתאמנים"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isAdmin
              ? "צפייה וניהול של כל המשתמשים במערכת"
              : "צפייה וניהול המתאמנים"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {sellable.length > 0 && (
            <NewTraineeSheet products={sellable} morningConfigured={isMorningConfigured()} cardLinksOpen={onlinePaymentsOpen()}
              cardEntryOpen={isAdmin && onlinePaymentsOpen() && staffCardEntryOpen()} isAdmin={isAdmin} />
          )}
          <ArboxSyncButton />
          {isAdmin && <UserImportDialog />}
          <UserExportButton users={usersWithBranches.filter((u) => !u.deleted_at)} />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            {isAdmin
              ? `רשימת משתמשים (${activeUserCount})`
              : `רשימת מתאמנים (${activeUserCount})`}
          </CardTitle>
          <CardDescription>
            {isAdmin
              ? "כל המשתמשים הרשומים במערכת"
              : "כל המתאמנים הרשומים במערכת"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <UserDataTable
            data={usersWithBranches}
            branches={activeBranchOptions}
            initialSearch={params.q || ""}
            initialRole={params.role || null}
            initialStatus={params.status || null}
            initialPosition={params.position || null}
            initialBranch={params.branch || null}
            initialShowDeleted={params.deleted === "true"}
            isAdmin={isAdmin}
            onlineBranchIds={onlineBranchIds}
          />
        </CardContent>
      </Card>
    </div>
  );
}
