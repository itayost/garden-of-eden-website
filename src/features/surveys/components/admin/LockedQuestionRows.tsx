import { Lock } from "lucide-react";

import type { SurveyQuestion } from "../../lib/types";
import { KIND_META } from "./kind-meta";

/** The Questions of a Survey that has Responses: what they say and what kind they are, none of it editable. */
export function LockedQuestionRows({ questions }: { questions: readonly SurveyQuestion[] }) {
  return (
    <ol>
      {questions.map((question, index) => {
        return (
          <li key={question.id} className="flex items-center gap-3 border-t border-forest/10 py-3 first:border-t-0">
            <span className="w-5 flex-none text-sm tabular-nums text-muted-foreground">{index + 1}</span>
            <span className="min-w-0 flex-1 leading-snug">
              <span className="block break-words font-semibold">{question.text}</span>
              <span className="block text-[13px] text-muted-foreground">
                {KIND_META[question.kind].label}
                {question.required ? "" : " · לא חובה"}
              </span>
            </span>
            <Lock aria-hidden="true" className="size-3.5 flex-none text-muted-foreground" />
          </li>
        );
      })}
    </ol>
  );
}
