import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ClipboardList } from "lucide-react";
import { LIST_CARD_CLASS, LIST_EMPTY_CLASS } from "@/components/admin/lists/list-styles";
import { EmptyState } from "@/components/ui/empty-state";
import { createAdminClient } from "@/lib/supabase/admin";
import { israelToday } from "@/lib/utils/tasks";
import { requireSurveyStaff } from "@/features/surveys/lib/actions/staff-access";
import { listFilterCounts } from "@/features/surveys/lib/list-view";
import { loadSurveyList } from "@/features/surveys/lib/queries";
import { matchesListFilter, parseListFilter } from "@/features/surveys/lib/state";
import { NewSurveyLink } from "@/features/surveys/components/admin/NewSurveyLink";
import { SurveyListFilters } from "@/features/surveys/components/admin/SurveyListFilters";
import { SurveyListTable } from "@/features/surveys/components/admin/SurveyListTable";

export const metadata: Metadata = { title: "סקרים | Garden of Eden" };

const NEW_SURVEY_HREF = "/admin/surveys/new";

interface PageProps {
  searchParams: Promise<{ state?: string }>;
}

export default async function SurveysPage({ searchParams }: PageProps) {
  // Admins and Branch managers; a Branch manager sees only their branches' Surveys.
  const access = await requireSurveyStaff();
  if ("error" in access) redirect("/admin");

  const filter = parseListFilter((await searchParams).state);
  const today = israelToday();
  // A failed read throws on purpose: the admin error page, not an empty list.
  const surveys = await loadSurveyList(createAdminClient(), access.viewer, today);
  const rows = surveys.filter((survey) => matchesListFilter(survey.state, filter));

  return (
    <div>
      <h1 className="sr-only">סקרים</h1>
      {surveys.length === 0 ? (
        <EmptyState icon={ClipboardList} title="עוד אין סקרים" cta={{ label: "סקר חדש", href: NEW_SURVEY_HREF }} />
      ) : (
        <>
          <NewSurveyLink href={NEW_SURVEY_HREF} />
          <section className={LIST_CARD_CLASS} aria-label="הסקרים">
            <SurveyListFilters picked={filter} counts={listFilterCounts(surveys.map((survey) => survey.state))} />
            {rows.length === 0 ? (
              <p className={LIST_EMPTY_CLASS}>אין סקרים במצב הזה</p>
            ) : (
              <SurveyListTable rows={rows} today={today} />
            )}
          </section>
        </>
      )}
    </div>
  );
}
