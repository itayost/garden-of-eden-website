import type { Metadata } from "next";

import { ActionTile, type ActionTileIcon } from "@/components/dashboard/ActionTile";
import { ownIntakeStatus } from "@/features/online-intake/lib/queries";
import type { IntakeStatus } from "@/features/online-intake/lib/status";
import { requireSubject } from "@/features/view-as/lib/subject";

export const metadata: Metadata = {
  title: "טפסים | Garden of Eden",
};

export default async function FormsPage() {
  const subject = await requireSubject("/dashboard/forms");
  const { db: supabase } = subject;
  const user = { id: subject.userId };

  const [{ data: nutritionForm }, intakeStatus] = await Promise.all([
    supabase.from("nutrition_forms").select("id").eq("user_id", user?.id || "").maybeSingle(),
    // Null for anyone who is not an online or hybrid trainee: no intake tile.
    ownIntakeStatus(user.id, subject.profile?.role),
  ]);

  const hasCompletedNutrition = !!nutritionForm;

  const forms: Array<{
    title: string;
    subtitle: string;
    icon: ActionTileIcon;
    href: string;
    completed?: boolean;
  }> = [
    ...(intakeStatus ? [intakeTile(intakeStatus)] : []),
    {
      title: "שאלון לפני אימון",
      subtitle: "למילוי לפני כל אימון",
      icon: "activity",
      href: "/dashboard/forms/pre-workout",
    },
    {
      title: "שאלון אחרי אימון",
      subtitle: "למילוי אחרי כל אימון",
      icon: "clipboard-check",
      href: "/dashboard/forms/post-workout",
    },
    {
      title: "שאלון תזונה",
      subtitle: hasCompletedNutrition ? "אין צורך למלא שוב" : "חובה באימון ראשון",
      icon: "salad",
      href: "/dashboard/forms/nutrition",
      completed: hasCompletedNutrition,
    },
    {
      title: "שאלון מנטלי",
      subtitle: "אחרי כל מפגש זום עם עומר",
      icon: "brain",
      href: "/dashboard/forms/mental",
    },
  ];

  return (
    <div className="space-y-6 md:space-y-8">
      <div>
        <h1 className="font-display text-3xl text-forest sm:text-4xl">שאלונים</h1>
        <p className="text-sm text-muted-foreground">
          מילוי השאלונים עוזר לנו להתאים את האימונים בצורה הטובה ביותר עבורך
        </p>
      </div>

      {/* The same ActionTile as the home page — one action language app-wide. */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {forms.map((form) => (
          <ActionTile
            key={form.href}
            href={form.href}
            icon={form.icon}
            title={form.title}
            subtitle={form.subtitle}
            completed={form.completed}
          />
        ))}
      </div>
    </div>
  );
}

const INTAKE_SUBTITLE: Record<IntakeStatus, string> = {
  not_sent: "חובה לפני שמתחילים",
  waiting_doctor: "מחכים לאישור רופא",
  ready: "נשלח",
};

/** The online intake's tile, first in the list for an online or hybrid trainee. */
function intakeTile(status: IntakeStatus) {
  return {
    title: "שאלון קליטה",
    subtitle: INTAKE_SUBTITLE[status],
    icon: "clipboard-list" as const,
    href: "/dashboard/forms/online-intake",
    completed: status !== "not_sent",
  };
}
