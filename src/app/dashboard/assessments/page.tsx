import type { Metadata } from "next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const metadata: Metadata = {
  title: "מבדקים | Garden of Eden",
};
import { Calendar, Target, TrendingUp, Activity, BarChart3, GitCompare } from "lucide-react";
import {
  ASSESSMENT_LABELS_HE,
  DRIBBLING_TEST_KEYS,
  ASSESSMENT_UNITS,
  COORDINATION_OPTIONS,
  LEG_POWER_OPTIONS,
  BODY_STRUCTURE_OPTIONS,
  getAssessmentCompleteness,
} from "@/types/assessment";
import type { PlayerAssessment } from "@/types/assessment";
import dynamic from "next/dynamic";

const AssessmentChartsWrapper = dynamic(
  () => import("./AssessmentChartsWrapper").then(m => ({ default: m.AssessmentChartsWrapper }))
);
import { ComparisonSelector } from "@/features/assessment-comparison";
import { resolveAgeGroup } from "@/lib/age-group-override";
import { requireSubject } from "@/features/view-as/lib/subject";
import { isOnlineOnly } from "@/features/branches/lib/track";
import { redirect } from "next/navigation";
import { HubTabs } from "@/components/dashboard/HubTabs";
import {
  HomeCard,
  HomeCardHeading,
  PageHeader,
  SEGMENT_LIST_CLASS,
  SEGMENT_TRIGGER_CLASS,
} from "@/components/dashboard/home-card";
import { cn } from "@/lib/utils";

export default async function DashboardAssessmentsPage() {
  const subject = await requireSubject("/dashboard/assessments");
  const { db: supabase, userId, profile } = subject;
  // An online-only trainee has no assessments or rankings: the menu hides them too.
  if (await isOnlineOnly(userId, profile?.role)) redirect("/dashboard");

  const { data: assessments } = (await supabase
      .from("player_assessments")
      .select("*")
      .eq("user_id", userId)
      // RLS hides deleted ones from a Trainee; a view as player reads with the service role.
      .is("deleted_at", null)
      .order("assessment_date", { ascending: true })) as unknown as { data: PlayerAssessment[] | null };

  // Get age group
  const ageGroup = profile ? resolveAgeGroup(profile) : null;

  // Helper functions
  const formatValue = (key: string, value: number | null) => {
    if (value === null || value === undefined) return "---";
    const unit = ASSESSMENT_UNITS[key];
    return unit ? `${value} ${unit}` : value.toString();
  };

  const getCategoricalLabel = (key: string, value: string | null) => {
    if (!value) return "---";
    switch (key) {
      case "coordination":
        return COORDINATION_OPTIONS.find((o) => o.value === value)?.label || value;
      case "leg_power_technique":
        return LEG_POWER_OPTIONS.find((o) => o.value === value)?.label || value;
      case "body_structure":
        return BODY_STRUCTURE_OPTIONS.find((o) => o.value === value)?.label || value;
      default:
        return value;
    }
  };

  const latestAssessment = assessments?.[assessments.length - 1] as PlayerAssessment | undefined;

  // No assessments yet
  if (!assessments || assessments.length === 0) {
    return (
      <div className="space-y-3">
        <HubTabs />
        <PageHeader title="המבדקים שלי" subtitle="צפייה בהיסטוריית המבדקים שלך" />

        <HomeCard className="items-center py-10 text-center">
          <HomeCardHeading icon={Target} title="אין מבדקים עדיין" as="h3" />
          <p className="text-sm text-muted-foreground">
            המאמן שלך יוסיף מבדקים כאן לאחר שתעבור הערכה
          </p>
        </HomeCard>

        {/* Motivational Cards */}
        <div className="grid gap-3 md:grid-cols-3">
          <HomeCard>
            <HomeCardHeading
              icon={Activity}
              as="h3"
              title="מבדקים פיזיים"
              subtitle="ספרינטים, קפיצות, גמישות ועוד - כל הנתונים שלך במקום אחד"
            />
          </HomeCard>
          <HomeCard>
            <HomeCardHeading
              icon={TrendingUp}
              as="h3"
              title="מעקב התקדמות"
              subtitle="עקוב אחרי השיפור שלך לאורך זמן וראה את ההתקדמות"
            />
          </HomeCard>
          <HomeCard>
            <HomeCardHeading
              icon={Target}
              as="h3"
              title="יעדים אישיים"
              subtitle="השווה את עצמך לשחקנים אחרים בקבוצת הגיל שלך"
            />
          </HomeCard>
        </div>
      </div>
    );
  }

  // Reverse for history display (newest first)
  const assessmentsForHistory = [...assessments].reverse();

  return (
    <div className="space-y-3">
      <HubTabs />
      <div className="pb-1">
        <h1 className="text-[28px] font-extrabold leading-tight text-forest">המבדקים שלי</h1>
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          {ageGroup && (
            <span className="rounded-full bg-chip px-2.5 py-0.5 text-xs font-bold text-forest">
              {ageGroup.label}
            </span>
          )}
          <span>{assessments.length} מבדקים</span>
          {latestAssessment && (
            <span>
              · מבדק אחרון{" "}
              {new Date(latestAssessment.assessment_date).toLocaleDateString("he-IL")}
            </span>
          )}
        </div>
      </div>

      {/* Main Content with Tabs */}
      <Tabs defaultValue="progress" dir="rtl">
        <TabsList className={cn(SEGMENT_LIST_CLASS, "mb-1")}>
          <TabsTrigger value="progress" className={SEGMENT_TRIGGER_CLASS}>
            <BarChart3 className="h-4 w-4" />
            <span className="hidden sm:inline">גרפי התקדמות</span>
            <span className="sm:hidden">התקדמות</span>
          </TabsTrigger>
          <TabsTrigger value="compare" className={SEGMENT_TRIGGER_CLASS}>
            <GitCompare className="h-4 w-4" />
            <span className="hidden sm:inline">השוואת מבדקים</span>
            <span className="sm:hidden">השוואה</span>
          </TabsTrigger>
          <TabsTrigger value="history" className={SEGMENT_TRIGGER_CLASS}>
            <Calendar className="h-4 w-4" />
            <span className="hidden sm:inline">היסטוריית מבדקים</span>
            <span className="sm:hidden">היסטוריה</span>
          </TabsTrigger>
        </TabsList>

        {/* Progress Charts Tab */}
        <TabsContent value="progress">
          <AssessmentChartsWrapper assessments={assessments} />
        </TabsContent>

        {/* Comparison Tab */}
        <TabsContent value="compare">
          <ComparisonSelector assessments={assessments} />
        </TabsContent>

        {/* History Tab */}
        <TabsContent value="history">
          <div>
            {/* Right Column - Assessment History */}
            <div className="space-y-3">
              {assessmentsForHistory.map((assessment) => {
                const a = assessment as PlayerAssessment;
                const completeness = getAssessmentCompleteness(a);

                return (
                  <Card key={a.id} className="text-forest">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <CardTitle className="text-base">
                            {new Date(a.assessment_date).toLocaleDateString("he-IL", {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            })}
                          </CardTitle>
                        </div>
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums",
                            completeness >= 80 ? "bg-done text-done-ink" : "bg-chip text-forest",
                          )}
                        >
                          {completeness}% מלא
                        </span>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
                        {/* Sprint Tests */}
                        <div>
                          <h4 className="font-medium mb-2 text-sm text-muted-foreground">
                            מבדקי ספרינט
                          </h4>
                          <div className="space-y-1 text-sm">
                            <div className="flex justify-between">
                              <span>{ASSESSMENT_LABELS_HE.sprint_5m}</span>
                              <span className="font-medium">
                                {formatValue("sprint_5m", a.sprint_5m)}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span>{ASSESSMENT_LABELS_HE.sprint_10m}</span>
                              <span className="font-medium">
                                {formatValue("sprint_10m", a.sprint_10m)}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span>{ASSESSMENT_LABELS_HE.sprint_20m}</span>
                              <span className="font-medium">
                                {formatValue("sprint_20m", a.sprint_20m)}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Dribbling Tests */}
                        <div>
                          <h4 className="font-medium mb-2 text-sm text-muted-foreground">
                            מבדקי כדרור
                          </h4>
                          <div className="space-y-1 text-sm">
                            {DRIBBLING_TEST_KEYS.map((key) => (
                              <div key={key} className="flex justify-between">
                                <span>{ASSESSMENT_LABELS_HE[key]}</span>
                                <span className="font-medium">{formatValue(key, a[key])}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Jump Tests */}
                        <div>
                          <h4 className="font-medium mb-2 text-sm text-muted-foreground">
                            מבדקי ניתור
                          </h4>
                          <div className="space-y-1 text-sm">
                            <div className="flex justify-between">
                              <span>{ASSESSMENT_LABELS_HE.jump_2leg_distance}</span>
                              <span className="font-medium">
                                {formatValue("jump_2leg_distance", a.jump_2leg_distance)}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span>{ASSESSMENT_LABELS_HE.jump_2leg_height}</span>
                              <span className="font-medium">
                                {formatValue("jump_2leg_height", a.jump_2leg_height)}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Categorical */}
                        <div>
                          <h4 className="font-medium mb-2 text-sm text-muted-foreground">
                            הערכות
                          </h4>
                          <div className="space-y-1 text-sm">
                            <div className="flex justify-between">
                              <span>{ASSESSMENT_LABELS_HE.coordination}</span>
                              <span className="font-medium">
                                {getCategoricalLabel("coordination", a.coordination)}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span>{ASSESSMENT_LABELS_HE.body_structure}</span>
                              <span className="font-medium">
                                {getCategoricalLabel("body_structure", a.body_structure)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Mental Notes */}
                      {(a.concentration_notes || a.decision_making_notes || a.work_ethic_notes) && (
                        <div className="mt-4 pt-4 border-t">
                          <h4 className="font-medium mb-2 text-sm text-muted-foreground">
                            הערכה מנטלית
                          </h4>
                          <div className="space-y-2 text-sm">
                            {a.concentration_notes && (
                              <div>
                                <span className="font-medium">{ASSESSMENT_LABELS_HE.concentration_notes}: </span>
                                <span className="text-muted-foreground">{a.concentration_notes}</span>
                              </div>
                            )}
                            {a.decision_making_notes && (
                              <div>
                                <span className="font-medium">{ASSESSMENT_LABELS_HE.decision_making_notes}: </span>
                                <span className="text-muted-foreground">{a.decision_making_notes}</span>
                              </div>
                            )}
                            {a.work_ethic_notes && (
                              <div>
                                <span className="font-medium">{ASSESSMENT_LABELS_HE.work_ethic_notes}: </span>
                                <span className="text-muted-foreground">{a.work_ethic_notes}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
