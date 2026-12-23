/**
 * The blocks a Training session is split into (online programs, stage 2):
 * lettered groups of exercises, each done its own way. Stored as one list on
 * the session or template, while every exercise row names its block by index;
 * no list means a plain session, exactly as before blocks existed. Pure.
 */

export const BLOCK_TYPE_KEYS = ["regular", "superset", "circuit", "interval", "amrap", "emom"] as const;
export type BlockType = (typeof BLOCK_TYPE_KEYS)[number];

export const BLOCK_TYPES: Record<BlockType, { label: string; about: string }> = {
  regular: { label: "רגיל", about: "תרגיל אחרי תרגיל, עם מנוחה בין סטים" },
  superset: { label: "סופרסט", about: "שניים או יותר ברצף, מנוחה בסוף הסבב" },
  circuit: { label: "מעגל", about: "כל התרגילים ברצף, כמה סבבים" },
  interval: { label: "אינטרוולים", about: "זמן עבודה וזמן מנוחה" },
  amrap: { label: "AMRAP", about: "כמה שיותר סבבים בזמן קבוע" },
  emom: { label: "EMOM", about: "סט בתחילת כל דקה" },
};

export interface WorkoutBlock {
  /** "" for a block nobody named. */
  name: string;
  type: BlockType;
  /** How many times the block is gone through; the block's, not each exercise's. */
  rounds: number | null;
  /** How long an AMRAP or an EMOM runs. */
  minutes: number | null;
}

export const PLAIN_BLOCK: WorkoutBlock = { name: "", type: "regular", rounds: null, minutes: null };

export const MAX_BLOCKS = 12;
export const MAX_BLOCK_NAME = 40;
export const MAX_ROUNDS = 99;
export const MAX_BLOCK_MINUTES = 120;
export const MAX_TEMPO_LENGTH = 20;
export const MAX_REST_SECONDS = 3600;

/** The block sets the rounds, so its exercises have no sets of their own. */
export const countsRounds = (type: BlockType) => type === "superset" || type === "circuit" || type === "interval";
/** The block runs on the clock. */
export const countsMinutes = (type: BlockType) => type === "amrap" || type === "emom";

export const blockLetter = (index: number) => String.fromCharCode(65 + index);

const wholeWithin = (value: unknown, max: number) =>
  typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= max ? value : null;

/** The stored list, or null for a plain session. An unknown type reads as a regular block. */
export function readBlocks(raw: unknown): WorkoutBlock[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  return raw.map((item) => {
    const block = (item ?? {}) as Record<string, unknown>;
    return {
      name: typeof block.name === "string" ? block.name : "",
      type: BLOCK_TYPE_KEYS.find((key) => key === block.type) ?? "regular",
      rounds: wholeWithin(block.rounds, MAX_ROUNDS),
      minutes: wholeWithin(block.minutes, MAX_BLOCK_MINUTES),
    };
  });
}

export interface BlockGroup<T> {
  block: WorkoutBlock;
  /** "B", or "" in a plain session. */
  letter: string;
  /** Each exercise with what it is called: "B2", or "2" in a plain session. */
  rows: { code: string; row: T }[];
}

/**
 * The exercises under their blocks, in order. A row whose block is missing
 * falls into the last one, so nothing a coach wrote ever disappears; a block
 * with no exercises is left out.
 */
export function groupByBlock<T extends { block_index?: number | null; order_index: number }>(
  blocks: WorkoutBlock[] | null,
  rows: readonly T[],
): BlockGroup<T>[] {
  const list = blocks ?? [PLAIN_BLOCK];
  const sorted = [...rows].sort((a, b) => a.order_index - b.order_index);
  return list
    .map((block, index) => {
      const letter = blocks ? blockLetter(index) : "";
      return {
        block,
        letter,
        rows: sorted
          .filter((row) => Math.min(row.block_index ?? 0, list.length - 1) === index)
          .map((row, i) => ({ code: `${letter}${i + 1}`, row })),
      };
    })
    .filter((group) => group.rows.length > 0);
}

/** "90 שניות", "2 דקות"; the short form is for a chip or a table cell. */
export function restText(seconds: number, short = false): string {
  if (seconds >= 120 && seconds % 60 === 0) return short ? `${seconds / 60} דק׳` : `${seconds / 60} דקות`;
  return short ? `${seconds} שנ׳` : `${seconds} שניות`;
}

const roundsText = (rounds: number | null) =>
  rounds === null ? "" : rounds === 1 ? " סבב אחד." : ` ${rounds} סבבים.`;

/** What a block's sentence reads off its exercises. */
interface HowRow {
  target_reps_he: string | null;
  target_duration_seconds: number | null;
  rest_seconds: number | null;
}

const workText = (row: HowRow) =>
  row.target_reps_he ?? (row.target_duration_seconds !== null ? restText(row.target_duration_seconds) : null);

/** Whether every exercise of an interval block works and rests alike, so the sentence can say it once. */
export function sameInterval(rows: readonly HowRow[]): boolean {
  return rows.every((row) => workText(row) === workText(rows[0]) && row.rest_seconds === rows[0].rest_seconds);
}

/** One sentence on how the block is done, for the player; null for a regular block. */
export function blockHow(group: BlockGroup<HowRow>): string | null {
  const { block, rows } = group;
  if (rows.length === 0) return null;
  const label = BLOCK_TYPES[block.type].label;
  const last = rows[rows.length - 1].row;
  switch (block.type) {
    case "regular":
      return null;
    case "superset":
    case "circuit": {
      const codes = rows.map((r) => r.code);
      const order =
        codes.length === 1
          ? codes[0]
          : codes.length <= 3
            ? codes.join(" ואז ")
            : `${codes[0]} עד ${codes[codes.length - 1]} ברצף`;
      const rest = last.rest_seconds ? `, נחים ${restText(last.rest_seconds)}` : "";
      // The mark keeps "B2. 4 סבבים" from reading as one left-to-right run.
      return `${label}: ${order}\u200F${rest}.${roundsText(block.rounds)}`;
    }
    case "interval": {
      const work = workText(rows[0].row);
      if (!work || !sameInterval(rows.map((r) => r.row))) return `${label}: עובדים ונחים לפי הזמנים של כל תרגיל.${roundsText(block.rounds)}`;
      const rest = last.rest_seconds ? `, ${restText(last.rest_seconds)} מנוחה` : "";
      return `${label}: ${work} עבודה${rest}.${roundsText(block.rounds)}`;
    }
    case "amrap":
      return `${label}: כמה שיותר סבבים${block.minutes ? ` ב-${block.minutes} דקות` : ""}.`;
    case "emom":
      return `${label}: סט בתחילת כל דקה${block.minutes ? `, ${block.minutes} דקות` : ""}.`;
  }
}
