/**
 * The report page as a story: the approved text cut into parts, each part
 * with the picture of what it talks about (the days trained, what the coaches
 * marked, sleep and the next game), plus the small rules the cards share.
 * Pure.
 *
 * Which picture goes with a part is the report reader's loose word match
 * (`sentence-facts.ts`): a pointer for display, never a decision. Every number
 * a picture shows is the stored Fact sheet's, never the model's; the model's
 * words are only the approved text, shown as written.
 */
import { shortDate } from "@/lib/utils/iso-date";
import { WORK_TOPICS } from "@/lib/validations/shift-report";
import { allowedNumbers, numberMatches, numbersIn } from "./fact-sheet/allowed-numbers";
import type { FactSheet, GoalFact } from "./fact-sheet/types";
import { hasPhrase, overlaps, sameWord, wordsOf } from "./hebrew-words";
import { formatNumber } from "./report-view";
import { reportWeekDays, weekdayOf } from "./report-week";
import { namesAttendance, namesHabits, splitSentences } from "./sentence-facts";

/** A part stays short enough to read in one go beside its picture. */
export const PIECE_MAX_WORDS = 38;
const MAX_MARKS = 3;
const WORDS_PER_SECOND = 2.5;
const LOOK_SECONDS = 3;
const MIN_SECONDS = 5;
const MAX_SECONDS = 15;

const DAY_LETTERS = ["א", "ב", "ג", "ד", "ה", "ו", "ש"];
const DAY_NAMES = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];

/** Quick tag labels are verbs in the masculine; the card shows the noun, which suits every player. */
const MARK_WORDS: Readonly<Record<string, string>> = {
  השקיע: "השקעה",
  התקדם: "התקדמות",
};

/** Words of praise: a sentence with one is about what the coaches marked, even when it names no mark. */
const PRAISE_WORDS = [
  "שיפור", "השתפר", "השתפרת", "התקדמות", "התקדם", "התקדמת", "הישג", "שיא", "השקעה", "השקיע", "השקעת",
  "מאמץ", "פרגון", "טכניקה", "ריכוז", "מנהיגות",
];

export type StoryTopic = "days" | "marks" | "night" | "game";
/** The order a picture is offered in, to a part that names none. */
const TOPICS: readonly StoryTopic[] = ["days", "marks", "night", "game"];

export interface StripDay {
  date: string;
  /** "א" for Sunday. */
  letter: string;
  /** "22.11". */
  label: string;
  trained: boolean;
}

export interface StoryGame {
  date: string;
  label: string;
  dayName: string;
  opponent: string;
}

export type StoryVisual =
  | { kind: "days"; total: number; days: StripDay[]; focus: string[] }
  | { kind: "marks"; words: string[] }
  | { kind: "night"; sleepAverage: number | null; checkins: number; game: StoryGame | null }
  | { kind: "game"; game: StoryGame };

/** A run of the text; `known` marks a number that is in the Fact sheet. */
export interface TextRun {
  text: string;
  known: boolean;
}

export interface StoryPiece {
  runs: TextRun[];
  visual: StoryVisual | null;
}

const countWords = (text: string) => text.split(/\s+/).filter((word) => word !== "").length;

function distinct(values: readonly string[]): string[] {
  return [...new Set(values)];
}

/** The seven days of the Report week, Friday to Thursday, the days trained marked. */
export function weekStrip(weekStart: string, trainedDates: readonly string[]): StripDay[] {
  return reportWeekDays(weekStart).map((date) => ({
    date,
    letter: DAY_LETTERS[weekdayOf(date)],
    label: shortDate(date),
    trained: trainedDates.includes(date),
  }));
}

/** How long a card stays up: about 2.5 words a second and 3 seconds to look, 5 to 15 seconds. */
export function readingSeconds(text: string): number {
  const seconds = countWords(text) / WORDS_PER_SECOND + LOOK_SECONDS;
  return Math.round(Math.min(MAX_SECONDS, Math.max(MIN_SECONDS, seconds)) * 10) / 10;
}

/** The week's marks: the coaches' categories and Quick tags, then the known topics worked on. */
function weekMarks(sheet: FactSheet): string[] {
  const topics: readonly string[] = WORK_TOPICS;
  return distinct([
    ...sheet.progress.flatMap((fact) => fact.categories),
    ...sheet.workedOn.flatMap((fact) => fact.items).filter((item) => topics.includes(item)),
  ]);
}

const showMark = (mark: string) => MARK_WORDS[mark] ?? mark;

function namesPraise(words: readonly string[]): boolean {
  return words.some((word) => PRAISE_WORDS.some((praise) => sameWord(word, praise)));
}

function namesGame(sheet: FactSheet, words: readonly string[]): boolean {
  return sheet.nextGame !== null && (hasPhrase(words, sheet.nextGame.opponent) || words.some((w) => sameWord(w, "משחק")));
}

/** The pictures this week has something for. */
function availableTopics(sheet: FactSheet): Set<StoryTopic> {
  const habits = sheet.habits;
  return new Set(
    TOPICS.filter((topic) => {
      if (topic === "days") return sheet.attendance.total > 0;
      if (topic === "marks") return weekMarks(sheet).length > 0;
      if (topic === "night") return habits !== null && (habits.checkins > 0 || habits.sleepAverage !== null);
      return sheet.nextGame !== null;
    }),
  );
}

/** The topics a sentence talks about, in the order pictures are offered. */
function topicsOf(sentence: string, sheet: FactSheet): StoryTopic[] {
  const words = wordsOf(sentence);
  const numbers = numbersIn(sentence);
  const marks = weekMarks(sheet);
  const named: Record<StoryTopic, boolean> = {
    days: namesAttendance(sheet, words),
    marks: marks.some((mark) => overlaps(words, mark)) || namesPraise(words),
    night: namesHabits(sheet, words, numbers),
    game: namesGame(sheet, words),
  };
  return TOPICS.filter((topic) => named[topic]);
}

function gameOf(sheet: FactSheet): StoryGame | null {
  const game = sheet.nextGame;
  if (game === null) return null;
  return { date: game.date, label: shortDate(game.date), dayName: DAY_NAMES[weekdayOf(game.date)], opponent: game.opponent };
}

/** The marks a part names first, then the week's others, up to three. */
function marksFor(sheet: FactSheet, text: string): string[] {
  const words = wordsOf(text);
  const marks = weekMarks(sheet);
  const named = marks.filter((mark) => overlaps(words, mark));
  return distinct([...named, ...marks]).slice(0, MAX_MARKS).map(showMark);
}

function visualOf(topic: StoryTopic, sheet: FactSheet, text: string, withGame: boolean): StoryVisual {
  if (topic === "days") {
    const { total, days } = sheet.attendance;
    return {
      kind: "days",
      total,
      days: weekStrip(sheet.week.from, days.map((day) => day.date)),
      focus: distinct(days.map((day) => day.focus).filter((focus): focus is string => focus !== null)),
    };
  }
  if (topic === "marks") return { kind: "marks", words: marksFor(sheet, text) };
  if (topic === "night") {
    const habits = sheet.habits;
    return {
      kind: "night",
      sleepAverage: habits?.sleepAverage ?? null,
      checkins: habits?.checkins ?? 0,
      game: withGame ? gameOf(sheet) : null,
    };
  }
  const game = gameOf(sheet);
  if (game === null) throw new Error("story: a game picture for a week without a game");
  return { kind: "game", game };
}

/** The text cut at the numbers, each number marked known when the Fact sheet has it. */
function runsOf(text: string, allowed: ReadonlySet<string>): TextRun[] {
  const runs: TextRun[] = [];
  const push = (part: string, known: boolean) => {
    if (part === "") return;
    const last = runs.at(-1);
    if (last && !last.known && !known) runs[runs.length - 1] = { text: last.text + part, known };
    else runs.push({ text: part, known });
  };
  let at = 0;
  for (const match of numberMatches(text)) {
    push(text.slice(at, match.index), false);
    push(match.raw, allowed.has(match.value));
    at = match.index + match.raw.length;
  }
  push(text.slice(at), false);
  return runs;
}

interface Group {
  sentences: string[];
  words: number;
  topic: StoryTopic | null;
  withGame: boolean;
}

/**
 * The text cut into parts for the story. A part grows sentence by sentence;
 * a sentence about a picture no part has shown yet starts a new part (the
 * game joins a part about sleep, on the night card), and a part past the word
 * limit is closed. A picture is shown once. A part that names nothing gets
 * the next picture nobody has used, so the week's facts still show; without
 * a Fact sheet, or when the week has nothing left, a part has no picture.
 */
export function storyPieces(text: string, sheet: FactSheet | null, maxWords = PIECE_MAX_WORDS): StoryPiece[] {
  const sentences = splitSentences(text).flat();
  const available = sheet ? availableTopics(sheet) : new Set<StoryTopic>();
  const used = new Set<StoryTopic>();
  const groups: Group[] = [];

  for (const sentence of sentences) {
    const words = countWords(sentence);
    const topic = sheet ? (topicsOf(sentence, sheet).find((t) => available.has(t) && !used.has(t)) ?? null) : null;
    const current = groups.at(-1);
    const fits = current !== undefined && current.words + words <= maxWords;
    const gameOnNight = current?.topic === "night" && topic === "game";
    if (current && fits && (topic === null || current.topic === null || gameOnNight)) {
      current.sentences.push(sentence);
      current.words += words;
      if (gameOnNight) current.withGame = true;
      else if (topic !== null) current.topic = topic;
      if (topic !== null) used.add(topic);
    } else {
      groups.push({ sentences: [sentence], words, topic, withGame: false });
      if (topic !== null) used.add(topic);
    }
  }

  for (const group of groups) {
    if (group.topic !== null) continue;
    const next = TOPICS.find((t) => available.has(t) && !used.has(t)) ?? null;
    group.topic = next;
    if (next !== null) used.add(next);
  }

  const allowed = sheet ? allowedNumbers(sheet) : new Set<string>();
  return groups.map((group) => {
    const joined = group.sentences.join(" ");
    return {
      runs: runsOf(joined, allowed),
      visual: sheet && group.topic ? visualOf(group.topic, sheet, joined, group.withGame) : null,
    };
  });
}

/** Each card's colour: its first choice, unless the card before already has it. */
export function settleTones<T extends string>(preferences: readonly (readonly T[])[]): T[] {
  const tones: T[] = [];
  for (const choices of preferences) {
    const before = tones.at(-1);
    tones.push(choices.find((tone) => tone !== before) ?? choices[0]);
  }
  return tones;
}

export interface ReportPhoto {
  url: string;
  /** The cut-out (background removed), drawn standing on the cover; else a round photo. */
  cutout: boolean;
}

const AVATARS_PATH = "/storage/v1/object/public/avatars/";

/** The address when it is a public avatar on the project's own storage, over https, with no credentials. */
function storageUrl(value: string | null, supabaseUrl: string | undefined): string | null {
  if (!value || !supabaseUrl) return null;
  try {
    const url = new URL(value);
    const base = new URL(supabaseUrl);
    const ok =
      url.protocol === "https:" &&
      url.origin === base.origin &&
      url.username === "" &&
      url.password === "" &&
      url.pathname.startsWith(AVATARS_PATH);
    return ok ? url.href : null;
  } catch {
    return null;
  }
}

/** The player's photo for the cover: the cut-out when there is one, else the plain photo, else none. */
export function reportPhoto(
  avatarUrl: string | null,
  processedUrl: string | null,
  supabaseUrl: string | undefined,
): ReportPhoto | null {
  const cutout = storageUrl(processedUrl, supabaseUrl);
  if (cutout) return { url: cutout, cutout: true };
  const plain = storageUrl(avatarUrl, supabaseUrl);
  return plain ? { url: plain, cutout: false } : null;
}

export interface GoalLane {
  /** Where the marker stands, 0 to 100. */
  percent: number;
  start: string | null;
  now: string | null;
  end: string;
  /** A timed test: the target is below the start. */
  lowerIsBetter: boolean;
}

/** A Goal drawn as a running lane from the start to the target. */
export function goalLane(goal: GoalFact): GoalLane {
  return {
    percent: Math.round(Math.min(100, Math.max(0, goal.progressPercent))),
    start: goal.baseline === null ? null : formatNumber(goal.baseline),
    now: goal.current === null ? null : formatNumber(goal.current),
    end: formatNumber(goal.target),
    lowerIsBetter: goal.baseline !== null && goal.target < goal.baseline,
  };
}
