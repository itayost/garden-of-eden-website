"use client";

import { useState } from "react";

import type { BranchOption } from "@/types/branches";
import { previewSurvey } from "../../lib/draft";
import { toEditorForm, toSurveyDraft, type EditorForm } from "../../lib/editor-model";
import { publishProblem } from "../../lib/publish";
import type { SurveyDraft, SurveyState } from "../../lib/types";
import { SurveyPopup } from "../trainee/SurveyPopup";
import { BuilderButtons } from "./BuilderButtons";
import { BuilderTopActions } from "./BuilderTopActions";
import { EditorBar } from "./EditorBar";
import { EditorHeader } from "./EditorHeader";
import { PublishNote } from "./PublishNote";
import { QuestionListEditor } from "./QuestionListEditor";
import { SettingsColumn } from "./SettingsColumn";
import { useBuilderActions } from "./useBuilderActions";

export interface SurveyBuilderProps {
  /** Null for a Survey that has never been saved. */
  surveyId: string | null;
  initial: SurveyDraft;
  state: SurveyState;
  /** Only the branches the viewer may choose. */
  branches: readonly BranchOption[];
  /** Today in Israel, from the server, so the publish rules agree with it. */
  today: string;
}

/** The name the preview thanks; the real popup uses the Trainee's own. */
const PREVIEW_FIRST_NAME = "נועם";

/**
 * The Survey builder: the Questions, one open at a time, with the settings
 * beside them on a computer and above them on a phone. Everything is edited in
 * one working copy and saved together from the bar at the bottom, which says
 * what is still missing.
 */
export function SurveyBuilder({ surveyId, initial, state, branches, today }: SurveyBuilderProps) {
  const [form, setForm] = useState<EditorForm>(() => toEditorForm(initial));
  const [previewOpen, setPreviewOpen] = useState(false);
  const draft = toSurveyDraft(form);
  const published = state !== "draft";
  const actions = useBuilderActions({ surveyId, published, draft, today });

  const change = (patch: Partial<EditorForm>) => {
    actions.clearErrors();
    setForm((current) => ({ ...current, ...patch }));
  };

  return (
    <div className="space-y-4">
      <BuilderTopActions
        savedId={actions.savedId}
        published={published}
        canPreview={form.questions.length > 0}
        onPreview={() => setPreviewOpen(true)}
      />
      <EditorHeader
        title={form.title.trim() || (actions.savedId === null ? "סקר חדש" : "סקר בלי כותרת")}
        state={state}
      />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_330px] lg:gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 lg:sticky lg:top-20 lg:col-start-2 lg:row-start-1">
          <SettingsColumn form={form} branches={branches} today={today} onChange={change} />
        </div>
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <QuestionListEditor
            questions={form.questions}
            showProblems={actions.attempted}
            onChange={(questions) => change({ questions })}
          />
        </div>
      </div>
      <EditorBar
        errors={actions.errors}
        note={<PublishNote problems={publishProblem(draft, today)} published={published} />}
      >
        <BuilderButtons published={published} actions={actions} />
      </EditorBar>
      {/* The draft in the Trainee's popup. The preview mode sends nothing. */}
      <SurveyPopup
        survey={previewSurvey(draft)}
        firstName={PREVIEW_FIRST_NAME}
        mode="preview"
        open={previewOpen}
        onOpenChange={setPreviewOpen}
      />
    </div>
  );
}
