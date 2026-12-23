/** The staff list of upcoming games: by day, with a branch filter. Pure. */
import { hebrewWeekday } from "@/lib/utils/date";
import { addDays, shortDate } from "@/lib/utils/iso-date";

export interface UpcomingGame {
  id: string;
  traineeId: string;
  name: string;
  /** YYYY-MM-DD. */
  date: string;
  opponent: string;
  branchIds: readonly string[];
}

export interface GameDay {
  date: string;
  /** "היום", "מחר", else the weekday. */
  title: string;
  /** "יום רביעי 23.12" beside today and tomorrow, "26.12" beside a weekday. */
  detail: string;
  games: UpcomingGame[];
}

function dayWords(date: string, today: string): Pick<GameDay, "title" | "detail"> {
  const weekday = hebrewWeekday(date);
  const day = shortDate(date);
  if (date === today) return { title: "היום", detail: `${weekday} ${day}` };
  if (date === addDays(today, 1)) return { title: "מחר", detail: `${weekday} ${day}` };
  return { title: weekday, detail: day };
}

/** The games by day, the nearest day first, each day by the player's name. */
export function gamesByDay(games: readonly UpcomingGame[], today: string): GameDay[] {
  const dates = [...new Set(games.map((game) => game.date))].sort();
  return dates.map((date) => ({
    date,
    ...dayWords(date, today),
    games: games.filter((game) => game.date === date).sort((a, b) => a.name.localeCompare(b.name, "he")),
  }));
}

export const gamesLabel = (count: number) => (count === 1 ? "משחק אחד" : `${count} משחקים`);

/** How many games each branch has; a player of two branches counts in both. */
export function branchCounts(games: readonly UpcomingGame[], branchIds: readonly string[]): Record<string, number> {
  return Object.fromEntries(branchIds.map((id) => [id, inBranch(games, id).length]));
}

export function inBranch(games: readonly UpcomingGame[], branchId: string | undefined): UpcomingGame[] {
  return games.filter((game) => !branchId || game.branchIds.includes(branchId));
}
