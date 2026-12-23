import { describe, expect, it } from "vitest";
import { branchCounts, gamesByDay, gamesLabel, inBranch, type UpcomingGame } from "../upcoming";

const game = (id: string, date: string, name: string, branchIds: string[] = ["ata"]): UpcomingGame => ({
  id,
  traineeId: `t-${id}`,
  name,
  date,
  opponent: "הפועל חיפה",
  branchIds,
});

// A Wednesday.
const TODAY = "2026-12-23";

describe("gamesByDay", () => {
  it("groups the games by day, nearest first, and sorts each day by name", () => {
    const days = gamesByDay(
      [game("1", "2026-12-26", "רוני גל"), game("2", "2026-12-23", "עומר לוי"), game("3", "2026-12-26", "איתי מזרחי")],
      TODAY,
    );
    expect(days.map((day) => day.date)).toEqual(["2026-12-23", "2026-12-26"]);
    expect(days[1].games.map((g) => g.name)).toEqual(["איתי מזרחי", "רוני גל"]);
  });

  it("names today and tomorrow with their weekday beside, and any other day by its weekday", () => {
    const days = gamesByDay(
      [game("1", "2026-12-23", "א"), game("2", "2026-12-24", "ב"), game("3", "2026-12-26", "ג"), game("4", "2026-12-29", "ד")],
      TODAY,
    );
    expect(days.map(({ title, detail }) => [title, detail])).toEqual([
      ["היום", "יום רביעי 23.12"],
      ["מחר", "יום חמישי 24.12"],
      ["שבת", "26.12"],
      ["יום שלישי", "29.12"],
    ]);
  });

  it("answers no days for no games", () => {
    expect(gamesByDay([], TODAY)).toEqual([]);
  });
});

describe("gamesLabel", () => {
  it("counts in Hebrew", () => {
    expect(gamesLabel(1)).toBe("משחק אחד");
    expect(gamesLabel(4)).toBe("4 משחקים");
  });
});

describe("the branch filter", () => {
  const games = [game("1", TODAY, "א"), game("2", TODAY, "ב", ["haifa"]), game("3", TODAY, "ג", ["ata", "online"])];

  it("counts a player of two branches in both", () => {
    expect(branchCounts(games, ["ata", "haifa", "online", "empty"])).toEqual({ ata: 2, haifa: 1, online: 1, empty: 0 });
  });

  it("keeps the picked branch's games, or all of them", () => {
    expect(inBranch(games, "ata").map((g) => g.id)).toEqual(["1", "3"]);
    expect(inBranch(games, undefined)).toHaveLength(3);
  });
});
