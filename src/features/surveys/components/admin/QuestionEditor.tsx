"use client";

import { useId } from "react";
import { ArrowDown, ArrowUp, ChevronDown } from "lucide-react";

import { NeedsLook } from "@/components/admin/lists/NeedsLook";
import { cn } from "@/lib/utils";
import { toDraftQuestion } from "../../lib/editor-model";
import { focusId } from "../../lib/focus-targets";
import { questionProblems } from "../../lib/publish";
import { KIND_META } from "./kind-meta";
import { QuestionFields, type QuestionFieldsProps } from "./QuestionFields";
import { ToolButton } from "./ToolButton";

interface QuestionEditorProps extends QuestionFieldsProps {
  count: number;
  open: boolean;
  onToggle: () => void;
  onMove: (direction: -1 | 1) => void;
}

/** What a folded row says: the text, the kind, and the first thing it still lacks. */
function RowText({ question }: Pick<QuestionEditorProps, "question">) {
  const text = question.text.trim();
  const [problem] = questionProblems(toDraftQuestion(question));
  return (
    <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-0.5">
      <span className="min-w-0 flex-1 basis-40 leading-snug">
        <span className={cn("block break-words font-semibold", text === "" && "text-muted-foreground")}>
          {text === "" ? "שאלה בלי טקסט" : question.text}
        </span>
        <span className="block text-[13px] text-muted-foreground">
          {KIND_META[question.kind].label}
          {question.required ? "" : " · לא חובה"}
        </span>
      </span>
      {problem !== undefined && <NeedsLook>{problem}</NeedsLook>}
    </span>
  );
}

/** One Question: a row with its place and arrows, which a tap opens into its fields. */
export function QuestionEditor({ count, open, onToggle, onMove, ...fields }: QuestionEditorProps) {
  const { question, number } = fields;
  // DOM ids come from useId, which agrees between the server render and the
  // client; the question's key is random per render pass and is only a React key.
  const bodyId = `question-body-${useId()}`;
  const index = number - 1;

  return (
    <li className={cn("border-t border-forest/10", open && "bg-chip/60")}>
      <div className="relative flex min-h-[60px] items-center gap-1 py-2 pe-3 ps-4">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={open ? bodyId : undefined}
          data-focus-id={focusId("question", index, "summary")}
          onClick={onToggle}
          // The ::after covers the whole row; the arrows sit above it.
          className="flex min-h-11 min-w-0 flex-1 items-center gap-3 text-start outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring"
        >
          {open ? (
            <span className="font-bold">שאלה {number}</span>
          ) : (
            <>
              <span className="w-5 shrink-0 text-sm tabular-nums text-muted-foreground">
                <span className="sr-only">שאלה </span>
                {number}
              </span>
              <RowText question={question} />
            </>
          )}
        </button>
        <span className="relative z-[1] flex shrink-0">
          <ToolButton
            label={`הזזת שאלה ${number} למעלה`}
            focusId={focusId("question", index, "up")}
            disabled={number === 1}
            onClick={() => onMove(-1)}
          >
            <ArrowUp />
          </ToolButton>
          <ToolButton
            label={`הזזת שאלה ${number} למטה`}
            focusId={focusId("question", index, "down")}
            disabled={number === count}
            onClick={() => onMove(1)}
          >
            <ArrowDown />
          </ToolButton>
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")}
        />
      </div>
      {open && (
        <div id={bodyId} className="px-4 pb-4">
          <QuestionFields {...fields} />
        </div>
      )}
    </li>
  );
}
