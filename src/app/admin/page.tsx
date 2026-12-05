import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ShiftStatusCard } from "@/components/admin/shifts/ShiftStatusCard";
import { loadMemberBranchOptions } from "@/features/branches/lib/memberships";
import { RefreshButton } from "@/features/staff-tasks/components/RefreshButton";
import { SignalMatrixCard } from "@/features/staff-tasks/components/SignalMatrixCard";
import { TaskBoard } from "@/features/staff-tasks/components/TaskBoard";
import { TeamReportsCard } from "@/features/staff-tasks/components/TeamReportsCard";
import { loadStaffBoard } from "@/features/staff-tasks/lib/load";
import { getBriefAction } from "@/lib/actions/daily-briefs";
import { createAdminClient } from "@/lib/supabase/admin";
import { cn } from "@/lib/utils";
import { getCurrentUser } from "@/lib/supabase/current-user";
import { getIsraelTime } from "@/lib/utils/israel-time";
import { israelToday } from "@/lib/utils/tasks";

export const metadata: Metadata = {
  title: "ניהול | Garden of Eden",
};

function greeting(hour: number): string {
  if (hour >= 5 && hour < 12) return "בוקר טוב";
  if (hour >= 12 && hour < 17) return "צהריים טובים";
  if (hour >= 17 && hour < 22) return "ערב טוב";
  return "לילה טוב";
}

const DATE_LINE = new Intl.DateTimeFormat("he-IL", {
  timeZone: "Asia/Jerusalem",
  weekday: "long",
  day: "numeric",
  month: "long",
});

/**
 * The staff home: what each role still has to do (src/features/staff-tasks),
 * the shift clock, and the day's brief. A trainer reads by time, a branch
 * manager and an admin by whose work it is, with the team's shift reports
 * beside it, and an admin with the open work of every branch.
 */
export default async function AdminDashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login?redirect=/admin");

  const now = new Date();
  const today = israelToday(now);
  const db = createAdminClient();
  const [board, shiftRead, branchOptions, brief] = await Promise.all([
    loadStaffBoard(),
    db
      .from("trainer_shifts")
      .select("id, start_time, shift_period")
      .eq("trainer_id", user.id)
      .is("end_time", null)
      .maybeSingle(),
    // Without the branch list the card still clocks in; the server picks or asks.
    loadMemberBranchOptions(db, user.id).catch((err: unknown) => {
      console.error("[admin] branch options failed:", err);
      return null;
    }),
    getBriefAction(today),
  ]);
  if ("error" in board) redirect("/dashboard");
  if (shiftRead.error) console.error("[admin] open shift read failed:", shiftRead.error);

  const failed = [
    ...board.failed,
    ...(shiftRead.error ? ["משמרת פתוחה"] : []),
    ...(branchOptions === null ? ["סניפי המשמרת"] : []),
  ];

  const briefText = "success" in brief ? brief.data?.content?.trim() : undefined;
  const hasAside = board.team !== null || board.matrix !== null;

  return (
    <div className={cn("mx-auto flex flex-col gap-6", hasAside ? "max-w-[1120px]" : "max-w-3xl")}>
      <header className="flex flex-col gap-1.5">
        <span className="text-sm text-muted-foreground">
          {DATE_LINE.format(now)} · {board.roleLine}
        </span>
        <h1 className="text-3xl font-extrabold tracking-tight">
          {greeting(getIsraelTime(now).hour)}
          {board.firstName ? `, ${board.firstName}` : ""}
        </h1>
        <p className="text-base font-medium text-foreground/85">{board.summary}</p>
      </header>

      <ShiftStatusCard
        initialShift={shiftRead.data ?? null}
        branchOptions={branchOptions ?? []}
        branchesUnknown={branchOptions === null}
        statusUnknown={Boolean(shiftRead.error)}
      />

      {briefText && (
        <div className="flex flex-col gap-1 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-[14.5px] leading-relaxed sm:flex-row sm:items-baseline sm:gap-3 dark:border-amber-900 dark:bg-amber-950/30">
          <strong className="whitespace-nowrap font-bold">בריף היום</strong>
          <span className="whitespace-pre-line text-foreground/85">{briefText}</span>
        </div>
      )}

      {failed.length > 0 && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <p className="min-w-0 flex-[1_1_240px]">
            <strong className="font-semibold">חלק מהדף לא נטען:</strong> {failed.join(", ")}.{" "}
            {board.failed.length > 0 ? "ייתכן שחסרות כאן משימות. " : ""}רענון קורא הכול מחדש.
          </p>
          <RefreshButton />
        </div>
      )}

      <div className="flex flex-wrap items-start gap-6">
        <div className="min-w-0 flex-[999_1_560px]">
          <TaskBoard sections={board.sections} someFailed={board.failed.length > 0} />
        </div>
        {hasAside && (
          <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-6">
            {board.matrix && (
              <SignalMatrixCard branches={board.matrix.branches} rows={board.matrix.rows} partial={failed.length > 0} />
            )}
            {board.team && <TeamReportsCard title={board.team.title} rows={board.team.rows} />}
          </aside>
        )}
      </div>
    </div>
  );
}
