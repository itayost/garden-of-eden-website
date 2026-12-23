import { rowsToExerciseInput } from "@/lib/utils/session-import";
import { MAX_EXERCISES_PER_SESSION } from "@/lib/validations/training-session";
import type { SessionBuilderRow } from "@/types/training-session";
import {
  countsMinutes,
  countsRounds,
  MAX_BLOCKS,
  readBlocks,
  type BlockType,
  type WorkoutBlock,
} from "./blocks";

/**
 * The blocks as the session builder and the template editor hold them, and
 * every act on them. Each act returns a new list; nothing is changed in
 * place. Pure.
 */

export interface BuilderBlock {
  /** Stable client key. */
  key: string;
  name: string;
  type: BlockType;
  /** Strings because they come straight off form inputs. */
  rounds: string;
  minutes: string;
  rows: SessionBuilderRow[];
}

/** What a block starts on when its type is picked. */
const START_ROUNDS = "3";
const START_MINUTES = "10";

export function newBlock(key: string, type: BlockType = "regular", rows: SessionBuilderRow[] = []): BuilderBlock {
  return {
    key,
    name: "",
    type,
    rounds: countsRounds(type) ? START_ROUNDS : "",
    minutes: countsMinutes(type) ? START_MINUTES : "",
    rows,
  };
}

/** A stored session or template as builder blocks; a plain one is a single regular block. */
export function toBuilderBlocks(stored: unknown, rows: readonly SessionBuilderRow[]): BuilderBlock[] {
  const blocks = readBlocks(stored);
  if (!blocks) return [newBlock("block-0", "regular", [...rows])];
  return blocks.map((block, index) => ({
    key: `block-${index}`,
    name: block.name,
    type: block.type,
    rounds: block.rounds === null ? "" : String(block.rounds),
    minutes: block.minutes === null ? "" : String(block.minutes),
    rows: rows.filter((row) => Math.min(row.blockIndex, blocks.length - 1) === index),
  }));
}

export const allRows = (blocks: readonly BuilderBlock[]) => blocks.flatMap((block) => block.rows);

/** One regular block with no name: a plain session, stored and shown as it always was. */
const isPlain = (blocks: readonly BuilderBlock[]) =>
  blocks.length <= 1 && blocks.every((block) => block.type === "regular" && block.name.trim() === "");

const number = (text: string) => (text.trim() === "" ? null : Number(text));

/**
 * The blocks as the save actions take them. A block with no exercises is not
 * saved, and one regular block with no name is a plain session, stored as it
 * always was. In a block of rounds every exercise is done once a round, so
 * its sets are the rounds; on the clock there are no sets to count.
 */
export function blocksToInput(blocks: readonly BuilderBlock[]) {
  const filled = blocks.filter((block) => block.rows.length > 0);
  const exercises = filled.flatMap((block, blockIndex) =>
    rowsToExerciseInput(
      block.rows.map((row) => ({
        ...row,
        blockIndex,
        targetSets: countsRounds(block.type) ? number(block.rounds) : countsMinutes(block.type) ? null : row.targetSets,
      })),
    ),
  );
  const list = filled.map((block): { name: string; type: BlockType; rounds: number | null; minutes: number | null } => ({
    name: block.name.trim(),
    type: block.type,
    rounds: countsRounds(block.type) ? number(block.rounds) : null,
    minutes: countsMinutes(block.type) ? number(block.minutes) : null,
  }));
  return { blocks: isPlain(filled) ? null : (list satisfies WorkoutBlock[]), exercises };
}

const mapBlock = (blocks: readonly BuilderBlock[], key: string, change: (block: BuilderBlock) => BuilderBlock) =>
  blocks.map((block) => (block.key === key ? change(block) : block));

export const patchBlock = (
  blocks: readonly BuilderBlock[],
  key: string,
  patch: Partial<Pick<BuilderBlock, "name" | "rounds" | "minutes">>,
) => mapBlock(blocks, key, (block) => ({ ...block, ...patch }));

/**
 * Another way to do the same exercises. The sets carry over: a regular
 * block's become the rounds, and a round block's rounds the sets.
 */
export function setBlockType(blocks: readonly BuilderBlock[], key: string, type: BlockType): BuilderBlock[] {
  return mapBlock(blocks, key, (block) => {
    const sets = block.rows.find((row) => row.targetSets !== null)?.targetSets ?? null;
    const rounds = countsRounds(block.type) ? block.rounds : sets === null ? "" : String(sets);
    return {
      ...block,
      type,
      rounds: countsRounds(type) ? rounds || START_ROUNDS : "",
      minutes: countsMinutes(type) ? block.minutes || START_MINUTES : "",
      rows:
        type === "regular" && countsRounds(block.type)
          ? block.rows.map((row) => ({ ...row, targetSets: number(block.rounds) }))
          : block.rows,
    };
  });
}

/** One place up or down; the ends stay. */
function swapped<T>(list: readonly T[], index: number, delta: -1 | 1): T[] {
  const target = index + delta;
  if (index < 0 || target < 0 || target >= list.length) return [...list];
  return list.map((item, i) => (i === index ? list[target] : i === target ? list[index] : item));
}

export const moveBlock = (blocks: readonly BuilderBlock[], key: string, delta: -1 | 1) =>
  swapped(blocks, blocks.findIndex((block) => block.key === key), delta);

export const removeBlock = (blocks: readonly BuilderBlock[], key: string) => blocks.filter((block) => block.key !== key);

/** The same blocks under keys of their own, so a copy never answers for the original. */
export const withFreshKeys = (blocks: readonly BuilderBlock[], keyFor: (of: string) => string): BuilderBlock[] =>
  blocks.map((block) => ({
    ...block,
    key: keyFor(block.key),
    rows: block.rows.map((row) => ({ ...row, key: keyFor(row.key) })),
  }));

/** Which stored row each saved row became; nothing when the two lists do not match row for row. */
export function storedKeys(
  saved: readonly SessionBuilderRow[],
  stored: readonly { id: string; exerciseId: string }[],
): Map<string, string> {
  const same = saved.length === stored.length && saved.every((row, index) => row.exerciseId === stored[index].exerciseId);
  return new Map(same ? saved.map((row, index) => [row.key, stored[index].id]) : []);
}

/** The rows under the ids they were stored with, so the next save names them; the rest is as it was. */
export const withStoredKeys = (blocks: readonly BuilderBlock[], keys: ReadonlyMap<string, string>): BuilderBlock[] =>
  blocks.map((block) => ({ ...block, rows: block.rows.map((row) => ({ ...row, key: keys.get(row.key) ?? row.key })) }));

/** A copy right after the block. */
export function duplicateBlock(
  blocks: readonly BuilderBlock[],
  key: string,
  keyFor: (of: string) => string,
): BuilderBlock[] {
  return blocks.flatMap((block) => (block.key === key ? [block, ...withFreshKeys([block], keyFor)] : [block]));
}

export const patchRow = (blocks: readonly BuilderBlock[], rowKey: string, patch: Partial<SessionBuilderRow>) =>
  blocks.map((block) => ({
    ...block,
    // Any edit clears the "seeded from the machine" mark: the numbers are the coach's now.
    rows: block.rows.map((row) => (row.key === rowKey ? { ...row, ...patch, seededFromEquipment: false } : row)),
  }));

/** Another exercise in the same place, starting from its own defaults. */
export const replaceRow = (blocks: readonly BuilderBlock[], rowKey: string, next: SessionBuilderRow) =>
  blocks.map((block) => ({ ...block, rows: block.rows.map((row) => (row.key === rowKey ? next : row)) }));

export const removeRow = (blocks: readonly BuilderBlock[], rowKey: string) =>
  blocks.map((block) => ({ ...block, rows: block.rows.filter((row) => row.key !== rowKey) }));

/** One place up or down; past the end of its block, into the next one. */
export function moveRow(blocks: readonly BuilderBlock[], rowKey: string, delta: -1 | 1): BuilderBlock[] {
  const from = blocks.findIndex((block) => block.rows.some((row) => row.key === rowKey));
  if (from < 0) return [...blocks];
  const rows = blocks[from].rows;
  const index = rows.findIndex((row) => row.key === rowKey);
  const inside = index + delta >= 0 && index + delta < rows.length;
  if (inside) return blocks.map((block, i) => (i === from ? { ...block, rows: swapped(rows, index, delta) } : block));
  const to = from + delta;
  if (to < 0 || to >= blocks.length) return [...blocks];
  return blocks.map((block, i) => {
    if (i === from) return { ...block, rows: rows.filter((row) => row.key !== rowKey) };
    if (i !== to) return block;
    return { ...block, rows: delta === 1 ? [rows[index], ...block.rows] : [...block.rows, rows[index]] };
  });
}

/** Whether a row or a block has somewhere to go that way. */
export function canMoveRow(blocks: readonly BuilderBlock[], rowKey: string, delta: -1 | 1): boolean {
  const flat = allRows(blocks);
  const last = delta === 1 ? flat.length - 1 : 0;
  const block = blocks.findIndex((b) => b.rows.some((row) => row.key === rowKey));
  return flat[last]?.key !== rowKey || (delta === 1 ? block < blocks.length - 1 : block > 0);
}

export interface AddResult {
  blocks: BuilderBlock[];
  /** Exercises left out because the session is full. */
  dropped: number;
}

const roomIn = (blocks: readonly BuilderBlock[]) => Math.max(MAX_EXERCISES_PER_SESSION - allRows(blocks).length, 0);

/** Exercises at the end of a block, up to what a session may hold. */
export function addRows(blocks: readonly BuilderBlock[], key: string, incoming: readonly SessionBuilderRow[]): AddResult {
  const taken = incoming.slice(0, roomIn(blocks));
  return {
    blocks: mapBlock(blocks, key, (block) => ({ ...block, rows: [...block.rows, ...taken] })),
    dropped: incoming.length - taken.length,
  };
}

/** Whole blocks at the end, in place of an empty one the coach has not touched. */
export function addBlocks(blocks: readonly BuilderBlock[], incoming: readonly BuilderBlock[]): AddResult {
  const kept = blocks.filter((block) => block.rows.length > 0 || block.name.trim() !== "" || block.type !== "regular");
  const fits = incoming.slice(0, Math.max(MAX_BLOCKS - kept.length, 0));
  const room = roomIn(kept);
  const sized = fits.reduce<BuilderBlock[]>((list, block) => {
    const left = room - allRows(list).length;
    return left <= 0 ? list : [...list, { ...block, rows: block.rows.slice(0, left) }];
  }, []);
  return { blocks: [...kept, ...sized], dropped: allRows(incoming).length - allRows(sized).length };
}

/**
 * A plain list from elsewhere (a program's week, the last session): only
 * exercises not there yet, so loading it twice adds nothing and what the
 * coach already tuned stays. They join the last block when it is a regular
 * one, else a block of their own.
 */
export function addPlainRows(
  blocks: readonly BuilderBlock[],
  incoming: readonly SessionBuilderRow[],
  newKey: string,
): AddResult {
  const present = new Set(allRows(blocks).map((row) => row.exerciseId));
  const fresh = incoming.filter((row) => !present.has(row.exerciseId));
  if (fresh.length === 0) return { blocks: [...blocks], dropped: 0 };
  const last = blocks[blocks.length - 1];
  return last?.type === "regular" ? addRows(blocks, last.key, fresh) : addBlocks(blocks, [newBlock(newKey, "regular", fresh)]);
}

/**
 * A template or the last session, brought into what is on the screen: its
 * blocks come as they are, a plain list only adds the exercises missing.
 * Everything gets keys of its own, so bringing the same one twice is safe.
 */
export function importBlocks(
  blocks: readonly BuilderBlock[],
  incoming: readonly BuilderBlock[],
  keyFor: (of: string) => string,
): AddResult {
  const fresh = withFreshKeys(incoming, keyFor);
  return isPlain(fresh) ? addPlainRows(blocks, allRows(fresh), keyFor("plain")) : addBlocks(blocks, fresh);
}
