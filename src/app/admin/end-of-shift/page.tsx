import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { typedFrom } from "@/lib/supabase/helpers";
import { ShiftReportForm, type ReportDay } from "@/components/admin/shift-report/ShiftReportForm";
import type { TrainerShiftReport } from "@/types/database";
import { getCurrentProfile, getCurrentUser } from "@/lib/supabase/current-user";
import { israelToday } from "@/lib/utils/tasks";
import { israelMinutesOfDay } from "@/lib/utils/israel-time";
import { shortDate } from "@/lib/utils/iso-date";
import { editableReportDates, reportDateFromParam } from "@/lib/shift-report/report-date";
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
  const [todayDate, yesterdayDate] = editableReportDates(today);
  const days: ReportDay[] = [
    { date: todayDate, label: "היום", dayName: "היום", href: `/admin/end-of-shift?date=${todayDate}` },
    {
      date: yesterdayDate,
      label: `אתמול, ${shortDate(yesterdayDate)}`,
      dayName: "אתמול",
      href: `/admin/end-of-shift?date=${yesterdayDate}`,
    },
  ];
  const day = days.find((d) => d.date === reportDate) ?? days[0];

  const supabase = await createClient();

  const [reportResult, slotsResult, traineesResult] = await Promise.all([
    supabase
      .from("trainer_shift_reports")
      .select("*")
      .eq("trainer_id", user.id)
      .eq("report_date", reportDate)
      .maybeSingle(),
    typedFrom(supabase, "daily_schedule_slots").select(ROSTER_SELECT).eq("schedule_date", reportDate) as Promise<{
      data: RosterSlot[] | null;
      error: { message: string } | null;
    }>,
    supabase
      .from("profiles")
      .select("id, full_name")
      .eq("role", "trainee")
      .eq("is_active", true)
      .is("deleted_at", null)
      .order("full_name"),
  ]);

  if (slotsResult.error) console.error("Load roster for shift report error:", slotsResult.error);
  const existingReport = (reportResult.data as TrainerShiftReport | null) ?? null;
  const roster = trainerRoster(slotsResult.data ?? [], user.id);
  const trainees = traineesResult.data ?? [];

  // A stored report can name a trainee who has since left the active list.
  const names = new Map<string, string>([
    ...trainees.map((t): [string, string] => [t.id, t.full_name || "ללא שם"]),
    ...roster.trainees.map((t): [string, string] => [t.id, t.full_name]),
  ]);
  const storedIds = existingReport ? columnsToForm(existingReport).trainee_ids : [];
  const missing = storedIds.filter((id) => !names.has(id));
  if (missing.length > 0) {
    const { data } = await supabase.from("profiles").select("id, full_name").in("id", missing);
    for (const p of data ?? []) names.set(p.id, p.full_name || "ללא שם");
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="mb-2 text-3xl font-bold">דוח סוף אימון</h1>
        <p className="text-muted-foreground">
          {existingReport ? "עריכת הדוח שכבר נשלח ליום הזה" : "שני שלבים: המתאמנים, ואז מה שהצוות צריך לדעת"}
        </p>
      </div>

      <ShiftReportForm
        key={reportDate}
        trainerId={user.id}
        trainerName={profile?.full_name || "מאמן"}
        day={day}
        days={days}
        roster={roster}
        trainees={trainees}
        names={[...names.entries()]}
        existingReport={existingReport}
      />
    </div>
  );
}
