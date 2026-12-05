import { EmptyState } from "@/components/ui/empty-state";
import { Utensils } from "lucide-react";
import {
  SleepChart,
  MealPlanPdfViewer,
  NutritionRecommendations,
  TraineeMeasurementsHistory,
} from "@/features/nutrition";
import { readMeasurements, readNutritionData } from "@/features/nutrition/lib/queries/read";
import type { Metadata } from "next";
import { requireSubject } from "@/features/view-as/lib/subject";

export const metadata: Metadata = {
  title: "תזונה | Garden of Eden",
};

export default async function NutritionPage() {
  const subject = await requireSubject("/dashboard/nutrition");
  // Read for the subject (the Trainee, or the viewed one in a view as
  // player); the trainee area never shows the body fat percentage.
  const [nutritionData, measurements] = await Promise.all([
    readNutritionData(subject.db, subject.userId),
    readMeasurements(subject.db, subject.userId, { maskBodyFat: true }),
  ]);

  const allEmpty =
    nutritionData.sleepData.length === 0 &&
    !nutritionData.mealPlan &&
    !nutritionData.recommendation &&
    measurements.length === 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-forest">תזונה</h1>
        <p className="text-muted-foreground">
          מעקב אחר שינה, תוכנית תזונה והמלצות אישיות
        </p>
      </div>

      {allEmpty ? (
        <EmptyState
          icon={Utensils}
          title="עדיין אין נתוני תזונה"
          description="מלאו שאלוני טרום אימון כדי לראות נתוני שינה. תוכנית התזונה וההמלצות יופיעו כאן לאחר שהמאמן יכין אותן עבורכם."
          cta={{ label: "מלאו שאלון טרום אימון", href: "/dashboard/forms/pre-workout" }}
        />
      ) : (
        <>
          <SleepChart data={nutritionData.sleepData} />

          <TraineeMeasurementsHistory measurements={measurements} />

          <MealPlanPdfViewer mealPlan={nutritionData.mealPlan} />

          <NutritionRecommendations
            recommendation={nutritionData.recommendation}
          />
        </>
      )}
    </div>
  );
}
