import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BackLink } from "@/components/admin/lists/BackLink";
import { LinkTabs } from "@/components/admin/lists/LinkTabs";
import { LIST_CARD_CLASS } from "@/components/admin/lists/list-styles";
import { createAdminClient } from "@/lib/supabase/admin";
import { israelToday } from "@/lib/utils/tasks";
import { isValidUUID } from "@/lib/validations/common";
import { listBranchesAction } from "@/features/branches/lib/actions/list-branches";
import { requireSurveyStaff } from "@/features/surveys/lib/actions/staff-access";
import { surveyCsvRows } from "@/features/surveys/lib/csv";
import { audienceText } from "@/features/surveys/lib/format";
import {
  canDeleteSurvey,
  canEditSurvey,
  canViewSurvey,
  visibleSurveyBranches,
} from "@/features/surveys/lib/permissions";
import {
  loadAudienceCandidates,
  loadReportRows,
  loadSurvey,
  loadWriterName,
  type Db,
  type LoadedSurvey,
} from "@/features/surveys/lib/queries";
import { buildSurveyReport, type ReportFilters, type SurveyReport } from "@/features/surveys/lib/report";
import { isNarrowed, parseReportFilters, parseResultsView, resultsHref, type ResultsView } from "@/features/surveys/lib/report-filters";
import { clampPage, runDatesText, segmentCounts } from "@/features/surveys/lib/results-view";
import { audienceReportPeople } from "@/features/surveys/lib/rows";
import { surveyState } from "@/features/surveys/lib/state";
import type { SurveyState, SurveyViewer } from "@/features/surveys/lib/types";
import { QuestionResults } from "@/features/surveys/components/admin/QuestionResults";
import { NOBODY_ANSWERED, ResultsBody } from "@/features/surveys/components/admin/ResultsBody";
import { ResultsFilters, SegmentChips } from "@/features/surveys/components/admin/ResultsFilters";
import { SeenNotAnsweredCard } from "@/features/surveys/components/admin/SeenNotAnsweredCard";
import { SummaryStrip } from "@/features/surveys/components/admin/SummaryStrip";
import { SurveyActions } from "@/features/surveys/components/admin/SurveyActions";
import { SurveyFacts } from "@/features/surveys/components/admin/SurveyFacts";

export const metadata: Metadata = { title: "תוצאות סקר | Garden of Eden" };

interface PageProps {
  params: Promise<{ surveyId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

type NamedBranch = { id: string; name: string };

/** The Survey's own branches by name, in the order the branches are kept. */
async function surveyBranches(branchIds: readonly string[]): Promise<NamedBranch[]> {
  const all = await listBranchesAction();
  return all
    .filter((branch) => branchIds.includes(branch.id))
    .map((branch) => ({ id: branch.id, name: branch.name_he }));
}

/**
 * Reads what the report is built from and builds it. A page past the last one
 * is built again for the last page, so an old link never shows an empty grid.
 * A failed read throws on purpose: the admin error page, not an empty report.
 */
async function buildReport(
  db: Db,
  survey: LoadedSurvey,
  branches: NamedBranch[],
  visibleBranchIds: string[] | null,
  filters: ReportFilters,
): Promise<SurveyReport> {
  const { record, questions } = survey;
  const [candidates, rows] = await Promise.all([
    loadAudienceCandidates(db, record.branchIds),
    loadReportRows(db, record.id),
  ]);
  const input = {
    questions,
    branches,
    responses: rows.responses,
    seen: rows.seen,
    audience: audienceReportPeople(candidates, record),
    visibleBranchIds,
    filters,
  };
  const report = buildSurveyReport(input);
  const page = clampPage(filters.page, report.rowCount);
  return page === filters.page ? report : buildSurveyReport({ ...input, filters: { ...filters, page } });
}

interface ResultsData {
  survey: LoadedSurvey;
  state: Exclude<SurveyState, "draft">;
  today: string;
  writerName: string;
  view: ResultsView;
  branches: NamedBranch[];
  visibleBranchIds: string[] | null;
  filters: ReportFilters;
  report: SurveyReport;
}

/** The checks, then everything the page shows. The redirects and the 404 are decided here. */
async function loadResultsData(
  viewer: SurveyViewer,
  surveyId: string,
  params: Awaited<PageProps["searchParams"]>,
): Promise<ResultsData> {
  if (!isValidUUID(surveyId)) notFound();
  const db = createAdminClient();
  const survey = await loadSurvey(db, surveyId);
  if (survey === null) notFound();
  const { record } = survey;
  if (!canViewSurvey(viewer.role, viewer.managedBranchIds, record.branchIds)) redirect("/admin/surveys");

  const today = israelToday();
  const state = surveyState(record, today);
  // A draft has no results; the builder owns it, with its delete and unpublish.
  if (state === "draft") redirect(`/admin/surveys/${record.id}/edit`);

  const visibleBranchIds = visibleSurveyBranches(viewer.role, viewer.managedBranchIds, record.branchIds);
  const filters = parseReportFilters(params, visibleBranchIds ?? record.branchIds);
  const [branches, writerName] = await Promise.all([
    surveyBranches(record.branchIds),
    loadWriterName(db, record.createdBy),
  ]);
  const report = await buildReport(db, survey, branches, visibleBranchIds, filters);
  return { survey, state, today, writerName, view: parseResultsView(params), branches, visibleBranchIds, filters, report };
}

/** What the viewer may do. The server actions refuse the rest; the page only hides it. */
function actionRights(viewer: SurveyViewer, { survey, state }: Pick<ResultsData, "survey" | "state">) {
  const { record, responseCount } = survey;
  const mayEdit = canEditSurvey(viewer.role, viewer.managedBranchIds, record.branchIds);
  return {
    // A Survey closed early takes no changes; the editor sends its viewer back here.
    canEdit: mayEdit && record.closedAt === null,
    canClose: mayEdit && state === "open",
    canDelete: canDeleteSurvey(viewer.role, viewer.managedBranchIds, record.branchIds, responseCount),
  };
}

/** The results Question by Question, and beside them who answered, who did not and the Survey's facts. */
function ByQuestion({ data }: { data: ResultsData }) {
  const { survey, state, today, writerName, branches, filters, report } = data;
  const { record, questions } = survey;
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_330px] lg:grid-rows-[auto_1fr] lg:gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="lg:col-start-2">
        <SummaryStrip totals={report.totals} byBranch={report.byBranch} />
      </div>
      <div className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">
        {report.totals.answered === 0 ? (
          <div className={LIST_CARD_CLASS}>{NOBODY_ANSWERED}</div>
        ) : (
          <QuestionResults questions={questions} summaries={report.questions} allRows={report.allRows} />
        )}
      </div>
      <div className="space-y-4 lg:col-start-2">
        <SeenNotAnsweredCard
          people={report.seenNotAnswered}
          allHref={resultsHref(record.id, "people", filters, "seen")}
        />
        <SurveyFacts
          state={state}
          audience={audienceText(branches.map((branch) => branch.name), record.birthYears)}
          audienceCount={report.totals.audience}
          dates={runDatesText(record, state, today)}
          writerName={writerName}
        />
      </div>
    </div>
  );
}

function ByPerson({ data }: { data: ResultsData }) {
  const { survey, filters, report } = data;
  return (
    <section className={LIST_CARD_CLASS} aria-label="התשובות לפי חניך">
      <div className="px-4 py-3.5">
        <SegmentChips counts={segmentCounts(report.totals)} />
      </div>
      <ResultsBody
        report={report}
        questions={survey.questions}
        segment={filters.segment}
        page={filters.page}
        narrowed={isNarrowed(filters)}
      />
    </section>
  );
}

function ResultsPageView({ viewer, data }: { viewer: SurveyViewer; data: ResultsData }) {
  const { survey, today, view, branches, visibleBranchIds, filters, report } = data;
  const { record, questions } = survey;
  const filterBranches = branches
    .filter((branch) => visibleBranchIds === null || visibleBranchIds.includes(branch.id))
    .map((branch) => ({ id: branch.id, nameHe: branch.name }));
  const rights = actionRights(viewer, data);
  const byQuestion = resultsHref(record.id, "questions", filters);
  const byPerson = resultsHref(record.id, "people", filters);

  return (
    <div className="space-y-4">
      <SurveyActions
        surveyId={record.id}
        {...rights}
        // The all-branch total reaches only a viewer who may delete the Survey.
        responseCount={rights.canDelete ? survey.responseCount : 0}
        csvRows={surveyCsvRows(questions, report.allRows)}
        csvFileName={`survey-${today}.csv`}
      />
      <header>
        <BackLink href="/admin/surveys">סקרים</BackLink>
        <h1 className="break-words text-xl font-extrabold leading-snug lg:text-2xl">{record.title}</h1>
      </header>
      <div className="flex flex-wrap items-center gap-2 lg:justify-between">
        <LinkTabs
          label="תצוגת התוצאות"
          tabs={[
            { href: byQuestion, label: "לפי שאלה" },
            { href: byPerson, label: "לפי חניך" },
          ]}
          active={view === "people" ? byPerson : byQuestion}
          className="min-w-0 max-lg:flex-1"
        />
        <ResultsFilters branches={filterBranches} birthYears={report.birthYears} search={view === "people"} />
      </div>
      {view === "people" ? <ByPerson data={data} /> : <ByQuestion data={data} />}
    </div>
  );
}

export default async function SurveyResultsPage({ params, searchParams }: PageProps) {
  // Admins and Branch managers; a manager reads only the Trainees of their branches.
  const access = await requireSurveyStaff();
  if ("error" in access) redirect("/admin");

  const { surveyId } = await params;
  const data = await loadResultsData(access.viewer, surveyId, await searchParams);
  return <ResultsPageView viewer={access.viewer} data={data} />;
}
