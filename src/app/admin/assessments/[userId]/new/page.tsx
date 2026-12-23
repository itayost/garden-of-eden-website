import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { assertTraineeInScope } from "@/lib/actions/shared/assert-trainee";
import { isValidUUID } from "@/lib/utils/uuid";
import { israelToday } from "@/lib/utils/tasks";
import { AssessmentForm } from "@/features/player-assessments/components/AssessmentForm";
import type { Profile } from "@/types/database";
import type { PlayerAssessment } from "@/types/assessment";

interface PageProps {
  params: Promise<{ userId: string }>;
}

export default async function NewAssessmentPage({ params }: PageProps) {
  const { userId } = await params;

  // Validate userId is a proper UUID
  if (!isValidUUID(userId)) {
    notFound();
  }

  // A trainee outside the caller's branches does not exist for them.
  if (await assertTraineeInScope(userId)) notFound();

  const supabase = await createClient();

  // Fetch player profile
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single() as unknown as { data: Profile | null };

  if (!profile) {
    notFound();
  }

  // The recent assessments, for the last value of each field
  const { data: earlier } = await supabase
    .from("player_assessments")
    .select("*")
    .eq("user_id", userId)
    .is("deleted_at", null)
    .order("assessment_date", { ascending: false })
    .limit(10);

  return (
    <AssessmentForm
      userId={userId}
      title={`מבדק חדש, ${profile.full_name || "שחקן"}`}
      today={israelToday()}
      existing={null}
      earlier={(earlier ?? []) as PlayerAssessment[]}
    />
  );
}
