import { createAdminClient } from "@/lib/supabase/admin";
import { loadStaffOptions } from "@/lib/staff-options";
import { mayLogSession } from "@/lib/schedule/training-week";
import { israelToday } from "@/lib/utils/tasks";
import { isValidDateString, isValidUUID } from "@/lib/validations/common";
import { PostWorkoutForm } from "./PostWorkoutForm";
import { requireSubject } from "@/features/view-as/lib/subject";

interface PageProps {
  searchParams: Promise<{ trainer?: string; date?: string }>;
}

/**
 * The post-training report. The trainer list is every active trainer and
 * admin, read here with the service role (trainees may not read staff
 * profiles under RLS): only names and ids reach the browser, and there is no
 * endpoint to call. The page checks the user itself before that read, since
 * a layout renders in parallel and does not guard a page's data.
 * ?trainer= and ?date= (from a finished workout) pin the coach, when listed,
 * and the day, when it is this week and not ahead (the days a session can be
 * finished on, mayLogSession()).
 */
export default async function PostWorkoutFormPage({ searchParams }: PageProps) {
  await requireSubject("/dashboard/forms/post-workout");
  const [{ trainer, date }, staff] = await Promise.all([
    searchParams,
    loadStaffOptions(createAdminClient()),
  ]);
  const trainers = staff ?? [];
  const today = israelToday();
  const pinned = {
    ...(trainer && isValidUUID(trainer) && trainers.some((option) => option.id === trainer)
      ? { trainer_id: trainer }
      : {}),
    ...(date && isValidDateString(date) && date <= today && mayLogSession(date, today)
      ? { training_date: date }
      : {}),
  };
  return <PostWorkoutForm trainers={trainers} pinned={pinned} />;
}
