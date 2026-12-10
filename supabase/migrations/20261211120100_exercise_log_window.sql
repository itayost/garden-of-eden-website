-- ===========================================
-- EXERCISE LOG WINDOW (online track, stage 3)
--
-- logExerciseAction refuses a log while the trainee's online intake waits
-- for a doctor's clearance, and a log of a session outside the current
-- Sunday-to-Saturday week (mayLogSession()). The trainee may also write
-- exercise_logs from the browser under their own RLS policies, so the same
-- two rules go into those policies, through one function:
--
-- public.trainee_may_log(session_exercise_id): false while the caller's
-- online_intakes row has a doctor reason and no clearance (security definer:
-- online_intakes is service role only), and, for a session exercise, false
-- unless its session falls in this week, Israel time.
--
-- The existing ownership check is kept as it was (20260806160000).
-- ===========================================

SET LOCAL lock_timeout = '3s';

CREATE OR REPLACE FUNCTION public.trainee_may_log(p_session_exercise_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  WITH today AS (
    SELECT (now() AT TIME ZONE 'Asia/Jerusalem')::date AS d
  )
  SELECT NOT EXISTS (
      SELECT 1
      FROM public.online_intakes oi
      WHERE oi.trainee_id = (SELECT auth.uid())
        AND cardinality(oi.doctor_reasons) > 0
        AND oi.doctor_cleared_at IS NULL
    )
    AND (
      p_session_exercise_id IS NULL
      OR EXISTS (
        SELECT 1
        FROM public.training_session_exercises tse
        JOIN public.training_sessions ts ON ts.id = tse.session_id
        CROSS JOIN today
        -- The Sunday of the session's week equals the Sunday of this week.
        WHERE tse.id = p_session_exercise_id
          AND ts.session_date - EXTRACT(DOW FROM ts.session_date)::int
            = today.d - EXTRACT(DOW FROM today.d)::int
      )
    );
$$;

COMMENT ON FUNCTION public.trainee_may_log(UUID) IS
  'Online track stage 3: the doctor hold and the current-week rule for a trainee''s own exercise log, used by the exercise_logs trainee policies.';

REVOKE ALL ON FUNCTION public.trainee_may_log(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.trainee_may_log(UUID) TO authenticated, service_role;

ALTER POLICY "exercise_logs_trainee_insert_own" ON public.exercise_logs
  WITH CHECK (
    trainee_id = (SELECT auth.uid())
    AND (
      session_exercise_id IS NULL
      OR EXISTS (
        SELECT 1
        FROM public.training_session_exercises tse
        JOIN public.training_sessions ts ON ts.id = tse.session_id
        WHERE tse.id = session_exercise_id
        AND ts.trainee_id = (SELECT auth.uid())
        AND tse.exercise_id = exercise_logs.exercise_id
      )
    )
    AND public.trainee_may_log(session_exercise_id)
  );

ALTER POLICY "exercise_logs_trainee_update_own" ON public.exercise_logs
  WITH CHECK (
    trainee_id = (SELECT auth.uid())
    AND (
      session_exercise_id IS NULL
      OR EXISTS (
        SELECT 1
        FROM public.training_session_exercises tse
        JOIN public.training_sessions ts ON ts.id = tse.session_id
        WHERE tse.id = session_exercise_id
        AND ts.trainee_id = (SELECT auth.uid())
        AND tse.exercise_id = exercise_logs.exercise_id
      )
    )
    AND public.trainee_may_log(session_exercise_id)
  );
