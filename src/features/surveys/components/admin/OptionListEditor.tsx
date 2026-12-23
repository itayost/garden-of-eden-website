"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { moveItem } from "../../lib/draft";
import { blankOption, type EditorOption } from "../../lib/editor-model";
import { ADD_OPTION_FOCUS, focusAfterMove, focusAfterRemove, focusId } from "../../lib/focus-targets";
import { SURVEY_LIMITS } from "../../lib/types";
import { ToolButton } from "./ToolButton";
import { useFocusRestore } from "./useFocusRestore";

interface OptionToolsProps {
  /** The option's 1-based number and the Question it is in ("בשאלה 3"), so each button says what it moves. */
  number: number;
  where: string;
  isFirst: boolean;
  isLast: boolean;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
}

function OptionTools({ number, where, isFirst, isLast, onMove, onRemove }: OptionToolsProps) {
  const index = number - 1;
  return (
    <div className="flex">
      <ToolButton
        label={`הזזת תשובה ${number} למעלה ${where}`}
        focusId={focusId("option", index, "up")}
        disabled={isFirst}
        onClick={() => onMove(-1)}
      >
        <ArrowUp />
      </ToolButton>
      <ToolButton
        label={`הזזת תשובה ${number} למטה ${where}`}
        focusId={focusId("option", index, "down")}
        disabled={isLast}
        onClick={() => onMove(1)}
      >
        <ArrowDown />
      </ToolButton>
      <ToolButton
        label={`מחיקת תשובה ${number} ${where}`}
        focusId={focusId("option", index, "remove")}
        onClick={onRemove}
      >
        <X />
      </ToolButton>
    </div>
  );
}

interface OptionRowProps {
  option: EditorOption;
  index: number;
  count: number;
  /** "בשאלה 3": which Question the row is in. */
  where: string;
  blank: boolean;
  autoFocus: boolean;
  onEdit: (label: string) => void;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
}

function OptionRow({ option, index, count, where, blank, autoFocus, onEdit, onMove, onRemove }: OptionRowProps) {
  const number = index + 1;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-1">
      <div className="min-w-0">
        <Input
          value={option.label}
          maxLength={SURVEY_LIMITS.optionMax}
          placeholder={`תשובה ${number}`}
          aria-label={`תשובה ${number} ${where}`}
          aria-invalid={blank || undefined}
          autoFocus={autoFocus}
          className="h-11 rounded-xl bg-card lg:h-10"
          onChange={(event) => onEdit(event.target.value)}
        />
        {blank && (
          <p className="mt-1 text-[13px] text-destructive">
            צריך למלא את התשובה או למחוק אותה
          </p>
        )}
      </div>
      <OptionTools
        number={number}
        where={where}
        isFirst={index === 0}
        isLast={index === count - 1}
        onMove={onMove}
        onRemove={onRemove}
      />
    </div>
  );
}

interface OptionListEditorProps {
  /** The Question's number, so each control says which Question it belongs to. */
  questionNumber: number;
  options: readonly EditorOption[];
  /** Outlines a blank option once the person has tried to publish. */
  showProblems: boolean;
  onChange: (next: EditorOption[]) => void;
}

/**
 * Which option was just added, and the edits to the list. Keys, not indexes,
 * keep each row's identity. After a move or a delete, keyboard focus goes back
 * to a control that is still there (see focus-targets).
 */
function useOptionList(options: readonly EditorOption[], onChange: (next: EditorOption[]) => void) {
  const [addedKey, setAddedKey] = useState<string | null>(null);
  const { listRef, restoreFocus } = useFocusRestore<HTMLDivElement>();

  const add = () => {
    const option = blankOption();
    setAddedKey(option.key);
    onChange([...options, option]);
  };
  const edit = (key: string, label: string) =>
    onChange(options.map((option) => (option.key === key ? { ...option, label } : option)));
  const move = (index: number, direction: -1 | 1) => {
    restoreFocus(focusAfterMove("option", index + direction, direction, options.length));
    onChange(moveItem(options, index, index + direction));
  };
  const remove = (index: number) => {
    restoreFocus(focusAfterRemove("option", index, options.length, ["remove"], ADD_OPTION_FOCUS));
    onChange(options.filter((_, position) => position !== index));
  };

  return { listRef, addedKey, add, edit, move, remove };
}

/** A Question's answers: type, add, remove and move them. */
export function OptionListEditor({ questionNumber, options, showProblems, onChange }: OptionListEditorProps) {
  const { listRef, addedKey, add, edit, move, remove } = useOptionList(options, onChange);

  return (
    <div ref={listRef} className="flex flex-col gap-2">
      <span className="text-sm font-medium">תשובות</span>
      {options.map((option, index) => (
        <OptionRow
          key={option.key}
          option={option}
          index={index}
          count={options.length}
          where={`בשאלה ${questionNumber}`}
          blank={showProblems && option.label.trim() === ""}
          autoFocus={option.key === addedKey}
          onEdit={(label) => edit(option.key, label)}
          onMove={(direction) => move(index, direction)}
          onRemove={() => remove(index)}
        />
      ))}
      <Button
        type="button"
        variant="ghost"
        size="tap"
        className="self-start font-bold"
        disabled={options.length >= SURVEY_LIMITS.optionsMax}
        data-focus-id={ADD_OPTION_FOCUS}
        onClick={add}
      >
        <Plus aria-hidden="true" />
        עוד תשובה
      </Button>
    </div>
  );
}
