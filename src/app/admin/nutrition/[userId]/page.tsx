import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import type { Profile, UserRole } from "@/types/database";
import { getNutritionData } from "@/features/nutrition";
import { MealPlanPdfUpload } from "@/components/admin/nutrition/MealPlanPdfUpload";
import { RecommendationForm } from "@/components/admin/nutrition/RecommendationForm";
import { MeasurementsCard } from "@/components/admin/nutrition/MeasurementsCard";
import { PersonHeader } from "@/components/admin/lists/PersonHeader";
import { SleepCard } from "@/components/admin/nutrition/SleepCard";
import { identityParts } from "@/features/player-page/lib/identity";
import { assertTraineeInScope } from "@/lib/actions/shared/assert-trainee";
import { isValidUUID } from "@/lib/validations/common";
import { getCurrentUser } from "@/lib/supabase/current-user";

interface PageProps {
  params: Promise<{ userId: string }>;
}

export default async function AdminTraineeNutritionPage({
  params,
}: PageProps) {
  const { userId } = await params;
  const supabase = await createClient();

  const user = await getCurrentUser();
  if (!user) {
    redirect("/auth/login");
  }

  // A trainee outside the caller's branches does not exist for them.
  if (!isValidUUID(userId) || (await assertTraineeInScope(userId))) notFound();

  const [{ data: trainee }, { data: callerProfile }] = await Promise.all([
    supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .is("deleted_at", null)
      .single() as unknown as Promise<{ data: Profile | null }>,
    supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .is("deleted_at", null)
      .single() as unknown as Promise<{ data: { role: UserRole } | null }>,
  ]);

  if (!trainee || trainee.role !== "trainee") {
    notFound();
  }

  const currentUserRole: UserRole = callerProfile?.role ?? "trainee";

  const nutritionData = await getNutritionData(userId);

  return (
    <div className="space-y-5 lg:space-y-6">
      <PersonHeader
        person={trainee}
        back={{ href: "/admin/nutrition", label: "חזרה לרשימה" }}
        subtitle={identityParts({ ...trainee, phone: null, branchNames: [] }).main.join(" · ")}
      />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-6">
        <div className="min-w-0 space-y-4 lg:space-y-6">
          <MealPlanPdfUpload userId={userId} existingPlan={nutritionData.mealPlan} />
          <RecommendationForm userId={userId} existingRecommendation={nutritionData.recommendation} />
          <MeasurementsCard userId={userId} dateOfBirth={trainee.birthdate} currentUserRole={currentUserRole} />
        </div>
        <SleepCard data={nutritionData.sleepData} />
      </div>
    </div>
  );
}
