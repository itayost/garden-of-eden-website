import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { assertTraineeInScope } from "@/lib/actions/shared/assert-trainee";
import { isValidUUID } from "@/lib/utils/uuid";
import { israelToday } from "@/lib/utils/tasks";
import { AssessmentForm } from "@/features/player-assessments/components/AssessmentForm";
import type { Profile } from "@/types/database";
import { getAssessmentCompleteness } from "@/types/assessment";
import type { PlayerAssessment } from "@/types/assessment";

interface PageProps {
  params: Promise<{ userId: string; assessmentId: string }>;
}

export default async function EditAssessmentPage({ params }: PageProps) {
  const { userId, assessmentId } = await params;

  if (!isValidUUID(userId) || !isValidUUID(assessmentId)) {
    notFound();
  }

  // A trainee outside the caller's branches does not exist for them.
  if (await assertTraineeInScope(userId)) notFound();

  const supabase = await createClient();

  // Fetch profile, current assessment, and all user assessments in parallel
  const [{ data: profile }, { data: assessment }, { data: allAssessments }] = await Promise.all([
    supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single() as unknown as { data: Profile | null },
    supabase
      .from("player_assessments")
      .select("*")
      .eq("id", assessmentId)
      .eq("user_id", userId)
      .is("deleted_at", null)
      .single() as unknown as { data: PlayerAssessment | null },
    supabase
      .from("player_assessments")
      .select("*")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .order("assessment_date", { ascending: false }) as unknown as { data: PlayerAssessment[] | null },
  ]);

  if (!profile || !assessment) {
    notFound();
  }

  const earlier = (allAssessments ?? []).filter((a) => a.assessment_date < assessment.assessment_date);

  const act = getAssessmentCompleteness(assessment) < 100 ? "השלמת מבדק" : "עריכת מבדק";
  return (
    <AssessmentForm
      userId={userId}
      title={`${act}, ${profile.full_name || "שחקן"}`}
      today={israelToday()}
      existing={assessment}
      earlier={earlier}
    />
  );
}
