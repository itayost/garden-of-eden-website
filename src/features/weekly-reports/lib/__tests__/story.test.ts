import { describe, expect, test } from "vitest";

import type { FactSheet, GoalFact } from "../fact-sheet/types";
import {
  goalLane,
  readingSeconds,
  reportPhoto,
  settleTones,
  storyPieces,
  weekStrip,
  type StoryPiece,
} from "../story";

function sheet(overrides: Partial<FactSheet> = {}): FactSheet {
  return {
    version: 1,
    week: { from: "2026-11-20", to: "2026-11-26" },
    player: { gender: "male", ageGroup: "U14", position: "קשר", branches: ["קריית אתא"] },
    attendance: {
      total: 2,
      lateCancels: 0,
      days: [
        { date: "2026-11-22", weekday: "יום ראשון", focus: "מסירות", trainers: ["יוסי"], source: "יומן" },
        { date: "2026-11-25", weekday: "יום רביעי", focus: "סיומות לשער", trainers: ["יוסי"], source: "יומן" },
      ],
    },
    workedOn: [{ date: "2026-11-22", source: "דוח משמרת", items: ["סיומות לשער", "מסירה ברגל החלשה כמו שעשינו באימון"] }],
    progress: [
      {
        date: "2026-11-22",
        source: "תגיות מהאימון",
        label: "תגיות המאמן",
        details: "בעיטה ברגל שמאל",
        categories: ["השקיע", "טכניקה טובה"],
      },
    ],
    habits: {
      checkins: 4,
      sleepAverage: 7.5,
      sleepLowest: 6,
      energyAverage: 4,
      sorenessDays: 0,
      preFormSleep: null,
      postForm: null,
    },
    assessment: null,
    goals: [],
    drills: [],
    nextGame: { date: "2026-11-28", opponent: "הפועל עכו" },
    hasNewMeasurement: false,
    hasDietitianNote: false,
    ...overrides,
  };
}

const PLAYER_TEXT = [
  "עומר, שבוע חזק. הגעת לשני אימונים, ביום ראשון וביום רביעי, ועבדנו על מסירות ועל סיומות לשער.",
  "המאמן יוסי סימן שהשקעת ושהטכניקה שלך נראתה טוב, במיוחד הבעיטה ברגל שמאל. רואים שיפור בדיוק המסירות שלך.",
  "ישנת בממוצע 7.5 שעות בלילה. לקראת המשחק מול הפועל עכו, נסה לשמור על שינה טובה גם בימים שלפניו. ממשיכים ככה.",
].join("\n\n");

const textOf = (piece: StoryPiece) => piece.runs.map((run) => run.text).join("");
const kinds = (pieces: readonly StoryPiece[]) => pieces.map((piece) => piece.visual?.kind ?? null);

describe("weekStrip", () => {
  test("gives the seven days from Friday to Thursday, marking the days trained", () => {
    expect(weekStrip("2026-11-20", ["2026-11-22", "2026-11-25"])).toEqual([
      { date: "2026-11-20", letter: "ו", label: "20.11", trained: false },
      { date: "2026-11-21", letter: "ש", label: "21.11", trained: false },
      { date: "2026-11-22", letter: "א", label: "22.11", trained: true },
      { date: "2026-11-23", letter: "ב", label: "23.11", trained: false },
      { date: "2026-11-24", letter: "ג", label: "24.11", trained: false },
      { date: "2026-11-25", letter: "ד", label: "25.11", trained: true },
      { date: "2026-11-26", letter: "ה", label: "26.11", trained: false },
    ]);
  });
});

describe("readingSeconds", () => {
  test("gives about 2.5 words a second plus 3 seconds to look", () => {
    expect(readingSeconds("אחת שתיים שלוש ארבע חמש שש שבע שמונה תשע עשר אחת שתיים שלוש ארבע חמש שש")).toBe(9.4);
  });

  test("keeps a short text up for 5 seconds and a long one for 15 at most", () => {
    expect(readingSeconds("שבוע טוב")).toBe(5);
    expect(readingSeconds(Array.from({ length: 80 }, () => "מילה").join(" "))).toBe(15);
  });
});

describe("storyPieces", () => {
  test("splits the text into parts, each with the picture of what it talks about", () => {
    const pieces = storyPieces(PLAYER_TEXT, sheet());
    expect(pieces.map(textOf)).toEqual([
      "עומר, שבוע חזק. הגעת לשני אימונים, ביום ראשון וביום רביעי, ועבדנו על מסירות ועל סיומות לשער.",
      "המאמן יוסי סימן שהשקעת ושהטכניקה שלך נראתה טוב, במיוחד הבעיטה ברגל שמאל. רואים שיפור בדיוק המסירות שלך.",
      "ישנת בממוצע 7.5 שעות בלילה. לקראת המשחק מול הפועל עכו, נסה לשמור על שינה טובה גם בימים שלפניו. ממשיכים ככה.",
    ]);
    expect(pieces[0].visual).toEqual({
      kind: "days",
      total: 2,
      days: weekStrip("2026-11-20", ["2026-11-22", "2026-11-25"]),
      focus: ["מסירות", "סיומות לשער"],
    });
    expect(pieces[1].visual).toEqual({ kind: "marks", words: ["טכניקה טובה", "השקעה", "סיומות לשער"] });
    expect(pieces[2].visual).toEqual({
      kind: "night",
      sleepAverage: 7.5,
      checkins: 4,
      game: { date: "2026-11-28", label: "28.11", dayName: "שבת", opponent: "הפועל עכו" },
    });
  });

  test("marks the numbers that come from the Fact sheet", () => {
    const [, , night] = storyPieces(PLAYER_TEXT, sheet());
    expect(night.runs.filter((run) => run.known).map((run) => run.text)).toEqual(["7.5"]);
    const [piece] = storyPieces("ישנת 9 שעות בממוצע.", sheet());
    expect(piece.runs.some((run) => run.known)).toBe(false);
  });

  test("gives a sentence about praise the week's marks when it names none of them", () => {
    const [, praise] = storyPieces("הגעת לשני אימונים. רואים התקדמות יפה.", sheet());
    expect(praise.visual).toEqual({ kind: "marks", words: ["השקעה", "טכניקה טובה", "סיומות לשער"] });
  });

  test("shows each picture once: a later sentence on the same topic stays in the part it follows", () => {
    const pieces = storyPieces("הגעת לשני אימונים. ישנת 7.5 שעות. היית ביום ראשון וביום רביעי.", sheet());
    expect(kinds(pieces)).toEqual(["days", "night"]);
    expect(textOf(pieces[1])).toBe("ישנת 7.5 שעות. היית ביום ראשון וביום רביעי.");
  });

  test("gives the game its own ticket when no part talks about sleep", () => {
    const pieces = storyPieces("הגעת לשני אימונים. בשבת יש משחק מול הפועל עכו.", sheet());
    expect(kinds(pieces)).toEqual(["days", "game"]);
  });

  test("gives a part that names no fact the next picture no part has used", () => {
    expect(kinds(storyPieces("שבוע טוב. ממשיכים ככה.", sheet()))).toEqual(["days"]);
    expect(kinds(storyPieces("ישנת טוב השבוע.", sheet({ habits: null })))).toEqual(["days"]);
  });

  test("starts a new part past the word limit", () => {
    const long = "הגעת לשני אימונים ביום ראשון וביום רביעי. היה שבוע טוב מאוד באמת. ממשיכים ככה כל הזמן.";
    const pieces = storyPieces(long, sheet(), 9);
    expect(pieces.map(textOf)).toEqual([
      "הגעת לשני אימונים ביום ראשון וביום רביעי.",
      "היה שבוע טוב מאוד באמת. ממשיכים ככה כל הזמן.",
    ]);
    expect(kinds(pieces)).toEqual(["days", "marks"]);
  });

  test("leaves out a picture the week has nothing for", () => {
    const empty = sheet({
      attendance: { total: 0, lateCancels: 0, days: [] },
      workedOn: [],
      progress: [],
      habits: null,
      nextGame: null,
    });
    expect(kinds(storyPieces(PLAYER_TEXT, empty))).toEqual([null, null]);
  });

  test("splits by words alone without a Fact sheet, and knows no number", () => {
    const pieces = storyPieces("ישנת 7.5 שעות. ממשיכים.", null);
    expect(kinds(pieces)).toEqual([null]);
    expect(pieces[0].runs).toEqual([{ text: "ישנת 7.5 שעות. ממשיכים.", known: false }]);
  });

  test("gives nothing for an empty text", () => {
    expect(storyPieces("  ", sheet())).toEqual([]);
  });
});

describe("settleTones", () => {
  test("takes each card's first colour unless the card before has it", () => {
    expect(settleTones([["lime"], ["paper", "lime"], ["paper", "lime"], ["field", "ink"]])).toEqual([
      "lime",
      "paper",
      "lime",
      "field",
    ]);
  });

  test("keeps the first colour when the card has no other", () => {
    expect(settleTones([["ink"], ["ink"]])).toEqual(["ink", "ink"]);
  });
});

describe("reportPhoto", () => {
  const BASE = "https://abc.supabase.co";
  const original = `${BASE}/storage/v1/object/public/avatars/u1/original/1.jpg`;
  const cutout = `${BASE}/storage/v1/object/public/avatars/u1/processed/1.png`;

  test("prefers the cut-out photo", () => {
    expect(reportPhoto(original, cutout, BASE)).toEqual({ url: cutout, cutout: true });
  });

  test("falls back to the plain photo", () => {
    expect(reportPhoto(original, null, BASE)).toEqual({ url: original, cutout: false });
  });

  test("takes only a public avatar on the project's own storage", () => {
    expect(reportPhoto("https://evil.example/storage/v1/object/public/avatars/a.png", null, BASE)).toBeNull();
    expect(reportPhoto(`http://abc.supabase.co/storage/v1/object/public/avatars/a.png`, null, BASE)).toBeNull();
    expect(reportPhoto(`${BASE}/storage/v1/object/public/other/a.png`, null, BASE)).toBeNull();
    expect(reportPhoto(`https://user:pw@abc.supabase.co/storage/v1/object/public/avatars/a.png`, null, BASE)).toBeNull();
    expect(reportPhoto("not a url", null, BASE)).toBeNull();
  });

  test("gives nothing without a photo or without the project's address", () => {
    expect(reportPhoto(null, null, BASE)).toBeNull();
    expect(reportPhoto(original, cutout, undefined)).toBeNull();
  });
});

describe("goalLane", () => {
  const GOAL: GoalFact = {
    metric: "ספרינט 10 מטר",
    baseline: 2.3,
    current: 2.12,
    target: 2,
    unit: "שניות",
    progressPercent: 60,
    status: "בדרך",
  };

  test("gives the start, where the player is now, the target and which way is better", () => {
    expect(goalLane(GOAL)).toEqual({ percent: 60, start: "2.3", now: "2.12", end: "2", lowerIsBetter: true });
  });

  test("keeps the marker on the lane and leaves out what is not known", () => {
    expect(goalLane({ ...GOAL, baseline: null, current: null, progressPercent: 140 })).toEqual({
      percent: 100,
      start: null,
      now: null,
      end: "2",
      lowerIsBetter: false,
    });
    expect(goalLane({ ...GOAL, target: 40, baseline: 30, progressPercent: -5 }).percent).toBe(0);
  });
});
