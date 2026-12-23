"use client";

import { useState } from "react";

import { LIST_CARD_CLASS, LIST_EMPTY_CLASS } from "@/components/admin/lists/list-styles";
import { Button } from "@/components/ui/button";
import { moveItem } from "../../lib/draft";
import { newEditorQuestion, type EditorQuestion } from "../../lib/editor-model";
import { ADD_QUESTION_FOCUS, focusAfterMove, focusAfterRemove } from "../../lib/focus-targets";
import { SURVEY_LIMITS, type QuestionKind } from "../../lib/types";
import { KIND_META, KIND_ORDER } from "./kind-meta";
import { QuestionEditor } from "./QuestionEditor";
import { useFocusRestore } from "./useFocusRestore";

interface QuestionListEditorProps {
  questions: readonly EditorQuestion[];
  showProblems: boolean;
  onChange: (next: EditorQuestion[]) => void;
}

function AddQuestionRow({ atLimit, onAdd }: { atLimit: boolean; onAdd: (kind: QuestionKind) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 border-t border-forest/10 px-4 py-3">
      <span className="me-1.5 text-sm text-muted-foreground max-lg:w-full">הוספת שאלה</span>
      {KIND_ORDER.map((kind, index) => {
        const { Icon, label } = KIND_META[kind];
        return (
          <Button
            key={kind}
            type="button"
            variant="outline"
            className="h-11 rounded-xl lg:h-10"
            disabled={atLimit}
            // Where focus lands when the last Question is deleted.
            data-focus-id={index === 0 ? ADD_QUESTION_FOCUS : undefined}
            onClick={() => onAdd(kind)}
          >
            <Icon aria-hidden="true" />
            {label}
          </Button>
        );
      })}
    </div>
  );
}

/**
 * Which Question is open and which was just added, and the edits to the list.
 * After a move or a delete, keyboard focus goes back to a control that is still
 * there (see focus-targets).
 */
function useQuestionList(questions: readonly EditorQuestion[], onChange: (next: EditorQuestion[]) => void) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [addedKey, setAddedKey] = useState<string | null>(null);
  const { listRef, restoreFocus } = useFocusRestore<HTMLElement>();

  const add = (kind: QuestionKind) => {
    const question = newEditorQuestion(kind);
    setOpenKey(question.key);
    setAddedKey(question.key);
    onChange([...questions, question]);
  };
  const replace = (next: EditorQuestion) =>
    onChange(questions.map((question) => (question.key === next.key ? next : question)));
  const move = (index: number, direction: -1 | 1) => {
    restoreFocus(focusAfterMove("question", index + direction, direction, questions.length));
    onChange(moveItem(questions, index, index + direction));
  };
  const remove = (index: number) => {
    if (openKey === questions[index].key) setOpenKey(null);
    restoreFocus(focusAfterRemove("question", index, questions.length, ["summary"], ADD_QUESTION_FOCUS));
    onChange(questions.filter((_, position) => position !== index));
  };
  const toggle = (key: string) => setOpenKey(openKey === key ? null : key);

  return { listRef, openKey, addedKey, add, replace, move, remove, toggle };
}

/**
 * The Questions in order, one open at a time, and a row to add one of each
 * kind: adding one opens it and its text field takes focus.
 */
export function QuestionListEditor({ questions, showProblems, onChange }: QuestionListEditorProps) {
  const { listRef, openKey, addedKey, add, replace, move, remove, toggle } = useQuestionList(questions, onChange);
  const atLimit = questions.length >= SURVEY_LIMITS.questionsMax;

  return (
    <section
      ref={listRef}
      aria-labelledby="questions-heading"
      className={LIST_CARD_CLASS}
    >
      <div className="flex items-baseline justify-between gap-3 p-4">
        <h2 id="questions-heading" className="text-lg font-bold">
          שאלות {questions.length > 0 && <span className="font-medium text-muted-foreground">{questions.length}</span>}
        </h2>
        <span className="text-[13px] text-muted-foreground">עד {SURVEY_LIMITS.questionsMax} שאלות</span>
      </div>
      {questions.length === 0 && <p className={LIST_EMPTY_CLASS}>עוד אין שאלות</p>}
      <ol>
        {questions.map((question, index) => (
          <QuestionEditor
            key={question.key}
            question={question}
            number={index + 1}
            count={questions.length}
            open={openKey === question.key}
            showProblems={showProblems}
            autoFocusText={question.key === addedKey}
            onToggle={() => toggle(question.key)}
            onChange={replace}
            onMove={(direction) => move(index, direction)}
            onRemove={() => remove(index)}
          />
        ))}
      </ol>
      <AddQuestionRow atLimit={atLimit} onAdd={add} />
    </section>
  );
}
