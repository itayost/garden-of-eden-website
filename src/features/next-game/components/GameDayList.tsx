import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { LIST_CARD_CLASS } from "@/components/admin/lists/list-styles";
import { cn } from "@/lib/utils";
import { gamesLabel, type GameDay } from "../lib/upcoming";

interface GameDayListProps {
  day: GameDay;
  /** Branch names by id, in display order; empty for a caller of one branch. */
  branchNames: ReadonlyMap<string, string>;
}

/** One day's games, a row per player; a row opens the player's page. */
export function GameDayList({ day, branchNames }: GameDayListProps) {
  return (
    <section className="space-y-2">
      <h2 className="flex items-baseline gap-2 px-1">
        <span className="text-[17px] font-bold">{day.title}</span>
        <span className="text-sm text-muted-foreground">{day.detail}</span>
        <span className="ms-auto text-sm text-muted-foreground">{gamesLabel(day.games.length)}</span>
      </h2>
      <ul className={cn(LIST_CARD_CLASS, "divide-y divide-forest/10")}>
        {day.games.map((game) => {
          const branches = [...branchNames].filter(([id]) => game.branchIds.includes(id)).map(([, name]) => name).join(", ");
          return (
            <li key={game.id}>
              <Link
                href={`/admin/users/${game.traineeId}`}
                className="flex min-h-[60px] items-center gap-3 px-4 py-2.5 outline-none ring-inset transition-colors hover:bg-chip/40 focus-visible:ring-[3px] focus-visible:ring-ring"
              >
                <span className="grid min-w-0 flex-1 gap-x-4 gap-y-0.5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1.4fr)_minmax(0,1fr)] lg:items-baseline">
                  <span className="truncate text-[15px] font-bold">{game.name}</span>
                  <span className="truncate text-[13.5px] text-muted-foreground lg:text-[15px] lg:text-foreground">
                    נגד {game.opponent}
                    {branches && <span className="lg:hidden"> · {branches}</span>}
                  </span>
                  <span className="hidden truncate text-sm text-muted-foreground lg:block">{branches}</span>
                </span>
                <ChevronLeft className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
