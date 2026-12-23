"use client";

import { useId } from "react";
import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { isChoiceKind } from "../../lib/draft";
import { withKind, type EditorQuestion } from "../../lib/editor-model";
import { SURVEY_LIMITS } from "../../lib/types";
import { KindPicker } from "./KindPicker";
import { OptionListEditor } from "./OptionListEditor";
import { RatingEndsEditor } from "./RatingEndsEditor";

export interface QuestionFieldsProps {
  question: EditorQuestion;
  /** 1-based, as the Trainee will count it. */
  number: number;
  showProblems: boolean;
  autoFocusText: boolean;
  onChange: (next: EditorQuestion) => void;
  onRemove: () => void;
}

/** What the chosen kind needs: the answers, the ends of the scale, or nothing. */
function KindFields({ question, number, showProblems, onChange }: Omit<QuestionFieldsProps, "autoFocusText" | "onRemove">) {
  if (isChoiceKind(question.kind)) {
    return (
      <OptionListEditor
        questionNumber={number}
        options={question.options}
        showProblems={showProblems}
        onChange={(options) => onChange({ ...question, options })}
      />
    );
  }
  if (question.kind === "rating") {
    return (
      <RatingEndsEditor
        questionNumber={number}
        lowLabel={question.lowLabel}
        highLabel={question.highLabel}
        onChange={(labels) => onChange({ ...question, ...labels })}
      />
    );
  }
  return <p className="text-sm text-muted-foreground">החניך כותב עד {SURVEY_LIMITS.textAnswerMax} תווים</p>;
}

/** The open Question: its text, its kind, what the kind needs, whether it must be answered, and its deletion. */
export function QuestionFields(props: QuestionFieldsProps) {
  const { question, number, showProblems, autoFocusText, onChange, onRemove } = props;
  const id = useId();
  const textBlank = showProblems && question.text.trim() === "";

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-text`}>השאלה</Label>
        <Input
          id={`${id}-text`}
          value={question.text}
          maxLength={SURVEY_LIMITS.questionTextMax}
          placeholder="מה רוצים לשאול?"
          aria-invalid={textBlank || undefined}
          autoFocus={autoFocusText}
          className="h-11 rounded-xl bg-card"
          onChange={(event) => onChange({ ...question, text: event.target.value })}
        />
      </div>
      <KindPicker
        label={`סוג שאלה ${number}`}
        kind={question.kind}
        onChange={(kind) => onChange(withKind(question, kind))}
      />
      <KindFields question={question} number={number} showProblems={showProblems} onChange={onChange} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex min-h-11 items-center gap-2.5">
          <Switch
            id={`${id}-required`}
            checked={question.required}
            onCheckedChange={(required) => onChange({ ...question, required })}
          />
          <Label htmlFor={`${id}-required`}>חובה לענות</Label>
        </span>
        <Button type="button" variant="ghost" size="tap" className="text-destructive hover:text-destructive" onClick={onRemove}>
          <Trash2 aria-hidden="true" />
          מחיקת השאלה
        </Button>
      </div>
    </div>
  );
}
