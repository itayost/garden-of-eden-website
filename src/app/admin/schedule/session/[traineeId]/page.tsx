import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { SessionBuilder } from "@/components/admin/schedule/SessionBuilder";
import { verifyAdminOrTrainer } from "@/lib/actions/shared";
import { assertTraineeInScope } from "@/lib/actions/shared/assert-trainee";
import { listTemplatesAction } from "@/lib/actions/session-templates";
import { getSessionAction } from "@/lib/actions/training-sessions";
import { createAdminClient } from "@/lib/supabase/admin";
import { listPrograms } from "@/features/workouts/lib/actions";
import { trackForUser } from "@/features/branches/lib/track";
import { WeekStrip } from "@/features/training-week/components/WeekStrip";
import { loadWeekContext, loadWeekSessions } from "@/features/training-week/lib/context";
import { trainsOnline } from "@/lib/branches/track";
import { israelToday } from "@/lib/utils/tasks";
import { isValidDateString, isValidUUID } from "@/lib/validations/common";

export const metadata: Metadata = {
  title: "בניית אימון | Garden of Eden",
};

interface PageProps {
  params: Promise<{ traineeId: string }>;
  searchParams: Promise<{ date?: string; slot?: string; branch?: string }>;
}

export default async function SessionBuilderPage({
  params,
  searchParams,
}: PageProps) {
  const { error: authError } = await verifyAdminOrTrainer();
  if (authError) redirect("/dashboard");

  const { traineeId } = await params;
  if (!isValidUUID(traineeId)) notFound();

  // The lookup below uses the admin client, so without this a trainer could
  // read another branch's trainee by typing the id into the URL. Saving
  // already refuses them, so this only makes the refusal honest and early.
  if (await assertTraineeInScope(traineeId)) notFound();

  const query = await searchParams;
  const date =
    query.date && isValidDateString(query.date) ? query.date : israelToday();
  const slotId = query.slot && isValidUUID(query.slot) ? query.slot : null;
  const branchId = query.branch && isValidUUID(query.branch) ? query.branch : null;

  // An online or hybrid trainee's sessions are built by the week (online
  // track, stage 3): the strip, with the team's days and the game beside
  // them, and the week acts. Slotless days only: a day opened from a Slot
  // stays that Slot's session, as before. Chained off the track (cached per
  // request) inside the batch, so it adds no round trip.
  const loadWeek = async () =>
    !slotId && trainsOnline(await trackForUser(traineeId))
      ? Promise.all([loadWeekContext(traineeId), loadWeekSessions(traineeId, date, { onlineOnly: true })])
      : null;
  // Admin client for the trainee lookup: no profiles RLS policy lets a
  // trainer read a trainee row, and trainers are this page's primary users.
  // Safe because verifyAdminOrTrainer() gated above. is_active matches the
  // save action's filter so a deactivated trainee 404s here instead of
  // failing after the trainer composed the whole session.
  const adminClient = createAdminClient();
  const [{ data: trainee }, sessionResult, programs, templatesResult, week] =
    await Promise.all([
      adminClient
        .from("profiles")
        .select("id, full_name")
        .eq("id", traineeId)
        .eq("role", "trainee")
        .eq("is_active", true)
        .is("deleted_at", null)
        .maybeSingle(),
      getSessionAction(traineeId, date, slotId),
      listPrograms(),
      listTemplatesAction(),
      loadWeek(),
    ]);

  if (!trainee) notFound();

  const weekStrip = week ? (
    <WeekStrip
      selected={date}
      today={israelToday()}
      sessions={week[1]}
      context={week[0]}
      hrefFor={(day) => `/admin/schedule/session/${traineeId}?date=${day}${branchId ? `&branch=${branchId}` : ""}`}
    />
  ) : undefined;

  const session = "success" in sessionResult ? sessionResult.data : null;
  const loadError = "error" in sessionResult ? sessionResult.error : null;
  // A failed template list only costs the import option, so it degrades to an
  // empty menu item rather than blocking the whole builder.
  const templates = "success" in templatesResult ? templatesResult.data : [];

  return (
    <SessionBuilder
      // Remount on trainee/date change: the builder seeds its rows from props
      // on mount, and a param-only navigation would otherwise carry trainee
      // A's exercises into trainee B's builder.
      // The session id too: copying a week can build the day on screen, and
      // the refresh must then show it.
      key={`${traineeId}-${date}-${session?.id ?? "new"}`}
      traineeId={traineeId}
      traineeName={trainee.full_name ?? "מתאמן"}
      date={date}
      slotId={slotId}
      branchId={branchId}
      session={session}
      loadError={loadError}
      programs={programs}
      templates={templates}
      weekStrip={weekStrip}
      // An online trainee is on no calendar list: back goes to their page.
      backHref={week ? `/admin/users/${traineeId}` : undefined}
    />
  );
}
