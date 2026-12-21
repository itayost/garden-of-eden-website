import Link from "next/link";
import { Check, ChevronLeft, Dumbbell } from "lucide-react";

import { CardIcon } from "@/components/dashboard/home-card";
import { typedFrom } from "@/lib/supabase/helpers";
import { cn } from "@/lib/utils";
import { israelToday } from "@/lib/utils/tasks";
import { getSubject } from "@/features/view-as/lib/subject";

/**
 * Dashboard-home teaser for today's session: a light card with the chip, a
 * forest progress bar and the done tint once finished. Self-fetching server
 * component; renders nothing when no session was built for today.
 */
export async function TodayWorkoutCard() {
  const subject = await getSubject();
  if (!subject) return null;
  const { db: supabase, userId } = subject;

  const { data } = await typedFrom(supabase, "training_sessions")
    .select("id, completed_at, exercises:training_session_exercises(id, logs:exercise_logs(id))")
    .eq("trainee_id", userId)
    .eq("session_date", israelToday())
    .maybeSingle();

  if (!data) return null;

  const session = data as {
    id: string;
    completed_at: string | null;
    exercises: { id: string; logs: { id: string }[] }[];
  };
  const total = session.exercises.length;
  const logged = session.exercises.filter((e) => e.logs.length > 0).length;
  const completed = Boolean(session.completed_at);
  const pct = total ? (logged / total) * 100 : 0;

  return (
    <Link
      href="/dashboard/workout"
      className={cn(
        "flex items-center gap-3 rounded-2xl border p-4 text-forest transition-transform active:scale-[0.98]",
        completed ? "border-done-ink/15 bg-done" : "border-forest/10 bg-card",
      )}
    >
      {completed ? (
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-forest text-brand-lime"
        >
          <Check className="size-5" />
        </span>
      ) : (
        <CardIcon icon={Dumbbell} />
      )}
      <div className="min-w-0 flex-1">
        <p className="text-base font-bold leading-snug">
          {completed ? "האימון של היום הושלם!" : "יש לך אימון היום!"}
        </p>
        <div className="mt-1.5 flex items-center gap-2">
          <div className={cn("h-1.5 w-24 overflow-hidden rounded-full", completed ? "bg-white/70" : "bg-chip")}>
            <div className="h-full rounded-full bg-forest" style={{ width: `${pct}%` }} />
          </div>
          <span className="text-xs text-muted-foreground tabular-nums">
            {logged}/{total} תרגילים
          </span>
        </div>
      </div>
      <ChevronLeft className="size-5 shrink-0 text-forest/50" aria-hidden="true" />
    </Link>
  );
}
