import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { readAllPages } from "@/lib/supabase/in-chunks";
import { ShiftReportForm, type ReportDay } from "@/components/admin/shift-report/ShiftReportForm";
import type { TrainerShiftReport } from "@/types/database";
import { getCurrentProfile, getCurrentUser } from "@/lib/supabase/current-user";
import { israelToday } from "@/lib/utils/tasks";
import { israelMinutesOfDay } from "@/lib/utils/israel-time";
import { editableReportDates, reportDateFromParam, reportDayNames } from "@/lib/shift-report/report-date";
import { trainerRoster, type RosterSlot } from "@/lib/shift-report/roster";
import { columnsToForm } from "@/lib/shift-report/report-columns";

interface EndOfShiftPageProps {
  searchParams: Promise<{ date?: string }>;
}

const ROSTER_SELECT =
  "start_time, called_off_at, trainers:daily_schedule_slot_trainers(trainer_id), trainees:daily_schedule_slot_trainees(trainee_id, trainee_name, order_index, cancelled_at, removed_at)";

export default async function EndOfShiftPage({ searchParams }: EndOfShiftPageProps) {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login?redirect=/admin/end-of-shift");

  const profile = await getCurrentProfile();
  if (profile?.role !== "trainer" && profile?.role !== "admin") redirect("/dashboard");

  const { date: dateParam } = await searchParams;
  const today = israelToday();
  const reportDate = reportDateFromParam(dateParam, today, israelMinutesOfDay(new Date()));
  const days: ReportDay[] = editableReportDates(today).map((date) => ({
    date,
    ...reportDayNames(date, today),
    href: `/admin/end-of-shift?date=${date}`,
  }));
  const day = days.find((d) => d.date === reportDate) ?? days[0];

  const supabase = await createClient();

  const [reportResult, slotsResult, traineesResult] = await Promise.all([
    supabase
      .from("trainer_shift_reports")
      .select("*")
      .eq("trainer_id", user.id)
      .eq("report_date", reportDate)
      .maybeSingle(),
    supabase.from("daily_schedule_slots").select(ROSTER_SELECT).eq("schedule_date", reportDate),
    // Every active trainee an admin may pick: past PostgREST's 1000-row page.
    readAllPages(() =>
      supabase
        .from("profiles")
        .select("id, full_name")
        .eq("role", "trainee")
        .eq("is_active", true)
        .is("deleted_at", null)
        .order("full_name")
        .order("id"),
    ),
  ]);

  // Without the stored report the form would open empty, and sending it would
  // overwrite the report already filed for the day. Stop here instead.
  if (reportResult.error) {
    console.error("Load shift report error:", reportResult.error);
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <h1 className="text-2xl font-bold sm:text-3xl">דוח סוף אימון</h1>
        <div role="alert" className="space-y-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4">
          <p className="font-semibold text-destructive">לא הצלחנו לבדוק אם כבר נשלח דוח ליום הזה</p>
          <p className="text-sm text-muted-foreground">
            הטופס לא נפתח כדי לא לדרוס דוח קיים. טיוטה שמילאת במכשיר הזה נשמרה ותחזור כשהטופס ייפתח.
          </p>
          <Button asChild variant="outline" className="h-11">
            <Link href={day.href}>לנסות שוב</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (slotsResult.error) console.error("Load roster for shift report error:", slotsResult.error);
  if (traineesResult.error) console.error("Load trainees for shift report error:", traineesResult.error);
  const existingReport = (reportResult.data as TrainerShiftReport | null) ?? null;
  const roster = trainerRoster((slotsResult.data ?? []) satisfies RosterSlot[], user.id);
  const trainees = traineesResult.data;

  // Names the active list does not hold: the roster's, and a stored report's
  // trainee who has since left the list. The form adds the list's own names.
  const listed = new Set(trainees.map((t) => t.id));
  const names = new Map<string, string>(
    roster.trainees.filter((t) => !listed.has(t.id)).map((t): [string, string] => [t.id, t.full_name]),
  );
  const storedIds = existingReport ? columnsToForm(existingReport).trainee_ids : [];
  const missing = storedIds.filter((id) => !listed.has(id) && !names.has(id));
  if (missing.length > 0) {
    const { data } = await supabase.from("profiles").select("id, full_name").in("id", missing);
    for (const p of data ?? []) names.set(p.id, p.full_name || "ללא שם");
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="mb-2 text-2xl font-bold sm:text-3xl">דוח סוף אימון</h1>
        <p className="text-muted-foreground">
          {existingReport
            ? "עריכת הדוח שכבר נשלח ליום הזה. השינויים נשמרים רק בסוף השלב השני."
            : "הדוח נשלח רק בסוף השלב השני. עד אז הוא נשמר כטיוטה במכשיר הזה."}
        </p>
      </div>

      <ShiftReportForm
        key={reportDate}
        trainerName={profile?.full_name || "מאמן"}
        day={day}
        days={days}
        roster={roster}
        trainees={trainees}
        names={[...names.entries()]}
        existingReport={existingReport}
        rosterFailed={slotsResult.error !== null}
        traineesFailed={traineesResult.error !== null}
      />
    </div>
  );
}
