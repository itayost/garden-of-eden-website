import type { Metadata } from "next";
import Link from "next/link";
import { notFound, unstable_rethrow } from "next/navigation";
import { Plus } from "lucide-react";
import { AssessmentExportButton } from "@/components/admin/exports/AssessmentExportButton";
import { AssessmentPdfButton } from "@/components/admin/exports/AssessmentPdfButton";
import { PersonHeader } from "@/components/admin/lists/PersonHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ProposalList } from "@/features/goal-proposals/components/ProposalList";
import { loadTraineeProposals } from "@/features/goal-proposals/lib/queries/views";
import type { ProposalView } from "@/features/goal-proposals/lib/proposal-view";
import { GoalManagementPanel, type PhysicalMetricKey } from "@/features/goals";
import { GOAL_METRICS } from "@/features/goals/lib/config/goal-config";
import { AssessmentNotesCard } from "@/features/player-assessments/components/AssessmentNotesCard";
import { CompareCard } from "@/features/player-assessments/components/CompareCard";
import { RatingsCard } from "@/features/player-assessments/components/RatingsCard";
import { getBranchScopeAction, verifyAdminOrTrainer } from "@/lib/actions/shared";
import { assertTraineeInScope } from "@/lib/actions/shared/assert-trainee";
import { resolveAgeGroup } from "@/lib/age-group-override";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentProfile } from "@/lib/supabase/current-user";
import { createClient } from "@/lib/supabase/server";
import { getPlayerRatings } from "@/lib/utils/get-player-ratings";
import { shortDateIn } from "@/lib/utils/iso-date";
import { israelToday } from "@/lib/utils/tasks";
import { isValidUUID } from "@/lib/utils/uuid";
import type { PlayerAssessment } from "@/types/assessment";
import type { Profile, PlayerGoalRow } from "@/types/database";

export const metadata: Metadata = {
  title: "מבדקי שחקן | Garden of Eden",
};

interface PageProps {
  params: Promise<{ userId: string }>;
}

/**
 * The Trainee's open Goal proposals, those of the caller's branches (the page
 * itself has checked the Trainee). A failed read is logged and shows no
 * proposal: the rest of the page still works.
 */
async function visibleProposals(userId: string): Promise<ProposalView[]> {
  try {
    const { error } = await verifyAdminOrTrainer();
    if (error) return [];
    const scopeResult = await getBranchScopeAction();
    if ("error" in scopeResult) return [];
    const { scope } = scopeResult.data;
    return await loadTraineeProposals(createAdminClient(), userId, scope.kind === "all" ? null : scope.ids);
  } catch (failure) {
    unstable_rethrow(failure);
    console.error("[goal-proposals] loading the Goals card's proposals failed:", failure);
    return [];
  }
}

export default async function PlayerAssessmentsPage({ params }: PageProps) {
  const { userId } = await params;

  // Validate userId is a proper UUID
  if (!isValidUUID(userId)) {
    notFound();
  }

  // A trainee outside the caller's branches does not exist for them.
  if (await assertTraineeInScope(userId)) notFound();

  const supabase = await createClient();
  const proposalsRead = visibleProposals(userId);

  // Fetch profile, assessments, and goals in parallel
  const [
    { data: profile },
    { data: assessments },
    { data: goalsData },
    viewer,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single() as unknown as { data: Profile | null },
    supabase
      .from("player_assessments")
      .select("*")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .order("assessment_date", { ascending: false }),
    supabase
      .from("player_goals")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }) as unknown as { data: PlayerGoalRow[] | null },
    getCurrentProfile(),
  ]);

  // Awaited before notFound(), so the read is never left unhandled.
  const proposals = await proposalsRead;

  if (!profile) {
    notFound();
  }

  const history = (assessments ?? []) as PlayerAssessment[];
  const latest = history.at(0);
  // Ratings: read latest snapshot row (frozen at assessment write time).
  const ratings = latest ? (await getPlayerRatings(supabase, profile.id)).ratings : null;

  // What the goal dialog starts from.
  const currentMetrics: Partial<Record<PhysicalMetricKey, number | null>> = latest
    ? Object.fromEntries(GOAL_METRICS.map((metric) => [metric, latest[metric]]))
    : {};

  const playerName = profile.full_name || "שחקן";
  const today = israelToday();
  const ageGroup = resolveAgeGroup(profile);
  const subtitle = [
    ageGroup?.labelHe,
    latest &&
      `${history.length === 1 ? "מבדק אחד" : `${history.length} מבדקים`}, האחרון ב-${shortDateIn(latest.assessment_date, today)}`,
  ].filter(Boolean);

  return (
    <div className="space-y-5 lg:space-y-6">
      <PersonHeader
        person={profile}
        back={{ href: "/admin/assessments", label: "חזרה לרשימה" }}
        subtitle={subtitle.join(" · ")}
        actions={
          latest && (
            <>
              <AssessmentExportButton playerName={playerName} assessments={history} />
              <AssessmentPdfButton playerName={playerName} assessments={history} />
              <Button asChild variant="brand" size="tap" className="max-lg:order-first max-lg:flex-1">
                <Link href={`/admin/assessments/${userId}/new`}>
                  <Plus aria-hidden="true" />
                  מבדק חדש
                </Link>
              </Button>
            </>
          )
        }
      />

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_350px] lg:gap-6">
        {latest ? (
          <CompareCard assessments={history} today={today} canDelete={viewer?.role === "admin"} />
        ) : (
          <Card className="items-center gap-1 px-4 py-10 text-center">
            <h2 className="font-bold">אין מבדקים עדיין</h2>
            <p className="text-sm text-muted-foreground">ההשוואה והדירוג יופיעו אחרי המבדק הראשון</p>
            <Button asChild variant="brand" size="tap" className="mt-3">
              <Link href={`/admin/assessments/${userId}/new`}>
                <Plus aria-hidden="true" />
                מבדק ראשון
              </Link>
            </Button>
          </Card>
        )}
        <div className="space-y-4 lg:row-span-2 lg:space-y-6">
          <GoalManagementPanel userId={userId} currentMetrics={currentMetrics} existingGoals={goalsData || []}>
            {proposals.length > 0 && <ProposalList proposals={proposals} />}
          </GoalManagementPanel>
          {ratings && (
            <div className="max-lg:hidden">
              <RatingsCard ratings={ratings} />
            </div>
          )}
        </div>
        <AssessmentNotesCard assessments={history} today={today} />
        {ratings && (
          <div className="lg:hidden">
            <RatingsCard ratings={ratings} />
          </div>
        )}
      </div>
    </div>
  );
}
