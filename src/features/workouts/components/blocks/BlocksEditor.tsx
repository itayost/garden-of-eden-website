"use client";

import { useState } from "react";
import { Bookmark, Plus } from "lucide-react";
import { toast } from "sonner";
import { CopyFromTemplateDialog } from "@/components/admin/schedule/CopyFromTemplateDialog";
import { SaveAsTemplateDialog } from "@/components/admin/schedule/SaveAsTemplateDialog";
import { Button } from "@/components/ui/button";
import { ExercisePicker } from "@/features/workouts/components/ExercisePicker";
import type { WorkoutExercise } from "@/features/workouts/lib/types";
import { cn } from "@/lib/utils";
import { exerciseToBuilderRow } from "@/lib/utils/session-import";
import { MAX_EXERCISES_PER_SESSION } from "@/lib/validations/training-session";
import { blockLetter, MAX_BLOCKS } from "@/lib/workouts/blocks";
import {
  addBlocks,
  addRows,
  allRows,
  canMoveRow,
  duplicateBlock,
  moveBlock,
  moveRow,
  newBlock,
  patchBlock,
  patchRow,
  removeBlock,
  removeRow,
  replaceRow,
  setBlockType,
  withFreshKeys,
  type AddResult,
  type BuilderBlock,
} from "@/lib/workouts/builder-blocks";
import type { SessionTemplateSummary } from "@/types/session-template";
import type { SessionBuilderRow } from "@/types/training-session";
import { BlockCard, type BlockActs } from "./BlockCard";
import { BlockTypeMenu } from "./BlockTypeMenu";
import { ExerciseRow, type RowActs } from "./ExerciseRow";
import { ExerciseSheet } from "./ExerciseSheet";
import { freshKey } from "./fresh-key";

/** Says how many exercises did not fit, and hands back the blocks. */
export function takeAdded({ blocks, dropped }: AddResult): BuilderBlock[] {
  if (dropped > 0) toast.error(`אפשר עד ${MAX_EXERCISES_PER_SESSION} תרגילים באימון. ${dropped} לא נוספו`);
  return blocks;
}

/**
 * The blocks of a session, a template or one saved block, and everything done
 * to them. The parent holds the blocks and decides what saving means.
 */
export function BlocksEditor({
  blocks,
  onChange,
  logByRowKey = {},
  savedBlocks = [],
  alone = false,
  addInBar = false,
  library,
}: {
  blocks: BuilderBlock[];
  onChange: (next: BuilderBlock[]) => void;
  /** What the trainee already did, in words, by row key. */
  logByRowKey?: Record<string, string>;
  /** The blocks kept for reuse. */
  savedBlocks?: SessionTemplateSummary[];
  /** Editing one saved block: no second one beside it. */
  alone?: boolean;
  /** Below a computer's width the page's bottom bar has the "new block" button. */
  addInBar?: boolean;
  /**
   * The page keeps the exercise library open beside the blocks: which block it
   * adds to, and what "+ exercise" does instead of opening the picker.
   */
  library?: { target: string; onTarget: (blockKey: string) => void; onAdd: (blockKey: string) => void };
}) {
  /** The library is open: to add to a block, or to put another exercise in a row's place. */
  const [picking, setPicking] = useState<{ blockKey: string } | { rowKey: string } | null>(null);
  const [openRow, setOpenRow] = useState<string | null>(null);
  const [saving, setSaving] = useState<BuilderBlock | null>(null);
  const [savedOpen, setSavedOpen] = useState(false);

  const full = blocks.length >= MAX_BLOCKS;

  const pick = (exercises: WorkoutExercise[]) => {
    if (!picking) return;
    const rows = exercises.map((exercise) => exerciseToBuilderRow(exercise, freshKey()));
    if ("blockKey" in picking) onChange(takeAdded(addRows(blocks, picking.blockKey, rows)));
    else if (rows[0]) onChange(replaceRow(blocks, picking.rowKey, rows[0]));
  };

  const blockActs = (block: BuilderBlock): BlockActs => ({
    onPatch: (patch) => onChange(patchBlock(blocks, block.key, patch)),
    onType: (type) => onChange(setBlockType(blocks, block.key, type)),
    onAdd: () => (library ? library.onAdd(block.key) : setPicking({ blockKey: block.key })),
    onDuplicate: () => {
      if (full) return toast.error(`אפשר עד ${MAX_BLOCKS} בלוקים`);
      if (allRows(blocks).length + block.rows.length > MAX_EXERCISES_PER_SESSION)
        return toast.error(`אפשר עד ${MAX_EXERCISES_PER_SESSION} תרגילים באימון`);
      onChange(duplicateBlock(blocks, block.key, freshKey));
    },
    onSave: () => setSaving(block),
    onMove: (delta) => onChange(moveBlock(blocks, block.key, delta)),
    onRemove: () => {
      const before = blocks;
      const next = removeBlock(blocks, block.key);
      onChange(next.length > 0 ? next : [newBlock(freshKey())]);
      if (block.rows.length > 0)
        toast("הבלוק נמחק", { action: { label: "ביטול", onClick: () => onChange(before) } });
    },
  });

  const rowActs = (row: SessionBuilderRow): RowActs => ({
    onPatch: (patch) => onChange(patchRow(blocks, row.key, patch)),
    onSwap: () => {
      setOpenRow(null);
      setPicking({ rowKey: row.key });
    },
    onMove: (delta) => onChange(moveRow(blocks, row.key, delta)),
    onRemove: () => {
      setOpenRow(null);
      onChange(removeRow(blocks, row.key));
    },
    canMoveUp: canMoveRow(blocks, row.key, -1),
    canMoveDown: canMoveRow(blocks, row.key, 1),
  });

  const placed = blocks.flatMap((block, b) =>
    block.rows.map((row, r) => ({ block, row, code: `${blockLetter(b)}${r + 1}` })),
  );
  const open = placed.find(({ row }) => row.key === openRow);
  const pickingBlock = picking && "blockKey" in picking ? blocks.findIndex((block) => block.key === picking.blockKey) : -1;

  return (
    <div className="space-y-3">
      {blocks.map((block, index) => (
        <BlockCard
          key={block.key}
          block={block}
          letter={blockLetter(index)}
          first={index === 0}
          last={index === blocks.length - 1}
          alone={alone}
          target={library?.target === block.key}
          onTarget={library && (() => library.onTarget(block.key))}
          acts={blockActs(block)}
        >
          {placed
            .filter((item) => item.block === block)
            .map(({ row, code }) => (
              <ExerciseRow
                key={row.key}
                row={row}
                code={code}
                block={block}
                acts={rowActs(row)}
                logged={logByRowKey[row.key]}
                onOpen={() => setOpenRow(row.key)}
              />
            ))}
        </BlockCard>
      ))}

      {!alone && (
        <div className="flex flex-wrap gap-2">
          <BlockTypeMenu onPick={(type) => onChange([...blocks, newBlock(freshKey(), type)])}>
            <Button variant="outline" size="tap" disabled={full} className={cn(addInBar && "max-lg:hidden")}>
              <Plus />
              בלוק
            </Button>
          </BlockTypeMenu>
          <Button variant="outline" size="tap" disabled={full || savedBlocks.length === 0} onClick={() => setSavedOpen(true)}>
            <Bookmark />
            בלוק שמור
          </Button>
        </div>
      )}

      {open && (
        <ExerciseSheet
          row={open.row}
          code={open.code}
          block={open.block}
          acts={rowActs(open.row)}
          logged={logByRowKey[open.row.key]}
          onRounds={(rounds) => onChange(patchBlock(blocks, open.block.key, { rounds }))}
          onClose={() => setOpenRow(null)}
        />
      )}

      <ExercisePicker
        open={picking !== null}
        onClose={() => setPicking(null)}
        onAdd={pick}
        single={picking !== null && "rowKey" in picking}
        title={pickingBlock >= 0 ? `הוספה לבלוק ${blockLetter(pickingBlock)}` : "החלפה בתרגיל אחר"}
        alreadyAddedIds={pickingBlock >= 0 ? blocks[pickingBlock].rows.map((row) => row.exerciseId) : undefined}
      />

      <CopyFromTemplateDialog
        kind="block"
        open={savedOpen}
        onOpenChange={setSavedOpen}
        templates={savedBlocks}
        onImport={(incoming) =>
          // Always a block of its own, a plain one too: that is what was picked.
          onChange(takeAdded(addBlocks(blocks, withFreshKeys(incoming, freshKey))))
        }
      />

      {saving && (
        <SaveAsTemplateDialog
          kind="block"
          open
          onOpenChange={(next) => !next && setSaving(null)}
          blocks={[saving]}
          defaultName={saving.name}
        />
      )}
    </div>
  );
}
