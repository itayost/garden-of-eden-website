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
import { ProgramBoard } from "@/features/training-programs/components/ProgramBoard";
import { loadProgramBoard, loadProgramTemplates } from "@/features/training-programs/lib/queries";
import { trainsOnline } from "@/lib/branches/track";
import { firstNameOf } from "@/lib/utils/profile";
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

  // An online or hybrid trainee is trained by the week, so their workouts are
  // built on the program screen. A day opened from a Slot stays that Slot's
  // session.
  const online = !slotId && trainsOnline(await trackForUser(traineeId));

  // Admin client for the trainee lookup: no profiles RLS policy lets a
  // trainer read a trainee row, and trainers are this page's primary users.
  // Safe because verifyAdminOrTrainer() gated above. is_active matches the
  // save action's filter so a deactivated trainee 404s here instead of
  // failing after the trainer composed the whole session.
  const adminClient = createAdminClient();
  const [{ data: trainee }, programs, templatesResult, weeks, sessionResult] = await Promise.all([
    adminClient
      .from("profiles")
      .select("id, full_name")
      .eq("id", traineeId)
      .eq("role", "trainee")
      .eq("is_active", true)
      .is("deleted_at", null)
      .maybeSingle(),
    listPrograms(),
    listTemplatesAction(),
    online ? Promise.allSettled([loadProgramBoard(traineeId, date), loadProgramTemplates()]) : null,
    online ? null : getSessionAction(traineeId, date, slotId),
  ]);

  if (!trainee) notFound();
  const name = trainee.full_name ?? "מתאמן";
  // A failed template list only costs the import option, so it degrades to an
  // empty menu item rather than blocking the whole builder.
  const templates = "success" in templatesResult ? templatesResult.data : [];

  if (weeks) {
    const [board, programTemplates] = weeks;
    if (board.status === "rejected") {
      console.error("Program board read failed:", board.reason);
      return <p className="py-12 text-center text-destructive">שגיאה בטעינת האימונים. רעננו את הדף.</p>;
    }
    if (programTemplates.status === "rejected") {
      console.error("Program templates read failed:", programTemplates.reason);
    }
    const { frame, firstDay } = board.value;
    return (
      <ProgramBoard
        // The screen holds a draft of these weeks: other weeks are another draft.
        key={`${traineeId}-${frame?.id ?? "week"}-${firstDay}`}
        trainee={{ id: traineeId, name, firstName: firstNameOf(name) }}
        date={date}
        today={israelToday()}
        data={board.value}
        grids={programs}
        templates={templates}
        programTemplates={programTemplates.status === "fulfilled" ? programTemplates.value : []}
      />
    );
  }

  const session = sessionResult && "success" in sessionResult ? sessionResult.data : null;
  const loadError = sessionResult && "error" in sessionResult ? sessionResult.error : null;

  return (
    <SessionBuilder
      // Remount on trainee/date change: the builder seeds its rows from props
      // on mount, and a param-only navigation would otherwise carry trainee
      // A's exercises into trainee B's builder.
      key={`${traineeId}-${date}-${session?.id ?? "new"}`}
      traineeId={traineeId}
      traineeName={name}
      date={date}
      slotId={slotId}
      branchId={branchId}
      session={session}
      loadError={loadError}
      programs={programs}
      templates={templates}
    />
  );
}
