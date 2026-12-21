import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CheckCircle } from "lucide-react";
import { ONLINE_INTAKE } from "../../../../../content/online-intake";
import { FormBackButton } from "@/components/forms";
import { CardIcon } from "@/components/dashboard/home-card";
import { Card, CardContent } from "@/components/ui/card";
import { IntakeForm } from "@/features/online-intake/components/IntakeForm";
import { IntakePromptCard } from "@/features/online-intake/components/IntakePromptCard";
import { ownIntakeStatus } from "@/features/online-intake/lib/queries";
import { requireSubject } from "@/features/view-as/lib/subject";
import { israelDateStr } from "@/lib/utils/israel-time";

export const metadata: Metadata = {
  title: "שאלון קליטה | Garden of Eden",
};

export default async function OnlineIntakePage() {
  const { userId, profile } = await requireSubject("/dashboard/forms/online-intake");
  const status = await ownIntakeStatus(userId, profile?.role);
  // Only online and hybrid trainees fill it; a failed read sends them home rather than to a second form.
  if (status === null) redirect("/dashboard");

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="sr-only">שאלון קליטה</h1>
      <FormBackButton />
      {status === "not_sent" ? (
        <IntakeForm userId={userId} birthdate={profile?.birthdate ?? null} today={israelDateStr(new Date())} />
      ) : (
        <div className="space-y-4">
          <Card className="py-12 text-center text-forest">
            <CardContent>
              <CardIcon icon={CheckCircle} tone="done" className="mx-auto mb-3" />
              <h2 className="mb-1 text-xl font-extrabold">השאלון נשלח</h2>
              <p className="text-sm text-muted-foreground">{ONLINE_INTAKE.thanks}</p>
            </CardContent>
          </Card>
          <IntakePromptCard status={status} />
        </div>
      )}
    </div>
  );
}
