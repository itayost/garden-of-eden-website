"use client";

import { surveyState } from "../../lib/state";
import type { SurveyQuestion, SurveyRecord } from "../../lib/types";
import { EditorBar } from "./EditorBar";
import { EditorHeader } from "./EditorHeader";
import { LockedActions } from "./LockedActions";
import { LockedDetailsPanel } from "./LockedDetailsPanel";
import { LockedReadOnlyPanels } from "./LockedReadOnlyPanels";
import { useLockedDetails } from "./useLockedDetails";

export interface LockedSurveyEditorProps {
  record: SurveyRecord;
  questions: readonly SurveyQuestion[];
  /** At least one: the Survey is locked because someone answered. */
  responseCount: number;
  /** The names of the Survey's branches, for the audience line. */
  branchNames: readonly string[];
  today: string;
}

/**
 * The editor for a Survey somebody has answered. The Questions and the
 * audience are shown as they are, locked so the results stay comparable;
 * the title, intro and close date can still change. A new close date that
 * reopens a Survey which ended by date says so.
 */
export function LockedSurveyEditor({ record, questions, responseCount, branchNames, today }: LockedSurveyEditorProps) {
  const details = useLockedDetails(record, today);
  const state = surveyState(record, today);

  return (
    <div className="space-y-4">
      <EditorHeader title={record.title} state={state} />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_330px] lg:gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 lg:sticky lg:top-20 lg:col-start-2 lg:row-start-1">
          <LockedDetailsPanel
            responseCount={responseCount}
            values={details.values}
            reopens={details.reopens}
            onEdit={details.edit}
          />
        </div>
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <LockedReadOnlyPanels branchNames={branchNames} birthYears={record.birthYears} questions={questions} />
        </div>
      </div>
      <EditorBar errors={details.errors}>
        <LockedActions surveyId={record.id} canClose={state === "open"} saving={details.saving} onSave={details.save} />
      </EditorBar>
    </div>
  );
}
