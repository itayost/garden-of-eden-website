import { BackLink } from "@/components/admin/lists/BackLink";
import type { SurveyState } from "../../lib/types";
import { SurveyStateBadge } from "./SurveyStateBadge";

/** The top of both editors: the way back to the list, and the Survey's name with its state. */
export function EditorHeader({ title, state }: { title: string; state: SurveyState }) {
  return (
    <header>
      <BackLink href="/admin/surveys">סקרים</BackLink>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h1 className="min-w-0 break-words text-xl font-extrabold leading-snug lg:text-2xl">{title}</h1>
        <SurveyStateBadge state={state} />
      </div>
    </header>
  );
}
