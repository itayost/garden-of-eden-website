import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChipCount, FILTER_CHIP_ROW_CLASS, filterChipClass } from "@/components/admin/lists/FilterChips";
import { LIST_CARD_CLASS, LIST_EMPTY_CLASS } from "@/components/admin/lists/list-styles";
import { listActiveBranchOptionsAction } from "@/features/branches/lib/actions/list-branches";
import { GameDayList } from "@/features/next-game/components/GameDayList";
import { loadUpcomingGames } from "@/features/next-game/lib/queries";
import { branchCounts, gamesByDay, inBranch } from "@/features/next-game/lib/upcoming";
import { getBranchScopeAction, verifyAdminOrTrainer } from "@/lib/actions/shared";
import { allowedBranches } from "@/lib/branches/resolve-branch";
import { cn } from "@/lib/utils";
import { israelToday } from "@/lib/utils/tasks";

export const metadata: Metadata = {
  title: "משחקים קרובים | Garden of Eden",
};

interface PageProps {
  searchParams: Promise<{ branch?: string }>;
}

export default async function AdminUpcomingGamesPage({ searchParams }: PageProps) {
  const { error } = await verifyAdminOrTrainer();
  if (error) redirect("/admin");
  const scopeResult = await getBranchScopeAction();
  if ("error" in scopeResult) redirect("/admin");
  const { scope } = scopeResult.data;

  const today = israelToday();
  const [params, games, active] = await Promise.all([
    searchParams,
    loadUpcomingGames(scope, today),
    listActiveBranchOptionsAction(),
  ]);
  const branches = allowedBranches(scope, active);
  const several = branches.length > 1;
  const branch = several ? branches.find(({ id }) => id === params.branch)?.id : undefined;
  const counts = branchCounts(games, branches.map(({ id }) => id));
  const days = gamesByDay(inBranch(games, branch), today);
  const branchNames = new Map(several ? branches.map(({ id, nameHe }) => [id, nameHe]) : []);
  const chips = [
    { id: undefined, label: "כל הסניפים", count: games.length },
    ...branches.map(({ id, nameHe }) => ({ id, label: nameHe, count: counts[id] })),
  ];

  return (
    <div className="max-w-4xl space-y-6">
      <h1 className="sr-only">משחקים קרובים</h1>
      {several && (
        <nav aria-label="סינון לפי סניף" className={FILTER_CHIP_ROW_CLASS}>
          {chips.map(({ id, label, count }) => (
            <Link
              key={id ?? "all"}
              href={id ? `/admin/upcoming-games?branch=${id}` : "/admin/upcoming-games"}
              replace
              scroll={false}
              aria-current={id === branch ? "page" : undefined}
              className={filterChipClass(id === branch)}
            >
              {label}
              <ChipCount>{count}</ChipCount>
            </Link>
          ))}
        </nav>
      )}
      {days.length === 0 ? (
        <div className={cn(LIST_CARD_CLASS, LIST_EMPTY_CLASS)}>
          <p className="text-[15px] font-bold text-foreground">אין משחקים קרובים</p>
          <p className="mt-1">שחקן יופיע כאן אחרי שיכתוב באפליקציה מתי המשחק הבא שלו.</p>
        </div>
      ) : (
        days.map((day) => <GameDayList key={day.date} day={day} branchNames={branchNames} />)
      )}
    </div>
  );
}
