-- ===========================================
-- WORKOUT BLOCKS, TEMPO, REST (online programs, stage 2)
--
-- A Training session and a Session template may be split into lettered
-- blocks (regular, superset, circuit, intervals, AMRAP, EMOM). The blocks
-- are one JSON list on the parent and each exercise names its block by index,
-- so a day stays a flat, ordered list for every reader that wants one. NULL
-- blocks = a plain list, which is every session built before this.
--
-- Every column is added with a default or NULL and both functions keep taking
-- the two arguments they take today, so the site that is live now goes on
-- working on top of this.
-- ===========================================

SET LOCAL lock_timeout = '3s';

ALTER TABLE public.training_sessions ADD COLUMN IF NOT EXISTS blocks JSONB;
ALTER TABLE public.training_session_exercises
  ADD COLUMN IF NOT EXISTS block_index  SMALLINT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tempo        TEXT,
  ADD COLUMN IF NOT EXISTS rest_seconds INTEGER;

-- kind: a whole session, or one block kept for reuse.
ALTER TABLE public.session_templates
  ADD COLUMN IF NOT EXISTS kind   TEXT NOT NULL DEFAULT 'session',
  ADD COLUMN IF NOT EXISTS blocks JSONB;
ALTER TABLE public.session_template_exercises
  ADD COLUMN IF NOT EXISTS block_index  SMALLINT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tempo        TEXT,
  ADD COLUMN IF NOT EXISTS rest_seconds INTEGER;

-- One tap on "done": the trainee did what the coach wrote, with the numbers
-- the target had. False = the trainee typed the numbers.
ALTER TABLE public.exercise_logs
  ADD COLUMN IF NOT EXISTS as_planned BOOLEAN NOT NULL DEFAULT FALSE;

-- The summary at the end of a workout is the post-workout form, of one session.
ALTER TABLE public.post_workout_forms
  ADD COLUMN IF NOT EXISTS duration_minutes INTEGER,
  ADD COLUMN IF NOT EXISTS session_id UUID REFERENCES public.training_sessions(id) ON DELETE SET NULL;

-- One summary a session, so sending it again never files a second form.
CREATE UNIQUE INDEX IF NOT EXISTS post_workout_forms_user_session_key
  ON public.post_workout_forms (user_id, session_id) WHERE session_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_post_workout_forms_session
  ON public.post_workout_forms (session_id) WHERE session_id IS NOT NULL;

DO $$
DECLARE
  v_table TEXT;
BEGIN
  FOREACH v_table IN ARRAY ARRAY['training_session_exercises', 'session_template_exercises'] LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = v_table || '_block_bounds') THEN
      EXECUTE format(
        'ALTER TABLE public.%I ADD CONSTRAINT %I CHECK (
           block_index BETWEEN 0 AND 25
           AND (tempo IS NULL OR char_length(tempo) <= 20)
           AND (rest_seconds IS NULL OR rest_seconds BETWEEN 0 AND 3600))',
        v_table, v_table || '_block_bounds');
    END IF;
  END LOOP;
  FOREACH v_table IN ARRAY ARRAY['training_sessions', 'session_templates'] LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = v_table || '_blocks_list') THEN
      EXECUTE format(
        'ALTER TABLE public.%I ADD CONSTRAINT %I CHECK (
           blocks IS NULL OR (jsonb_typeof(blocks) = ''array'' AND jsonb_array_length(blocks) BETWEEN 1 AND 26))',
        v_table, v_table || '_blocks_list');
    END IF;
  END LOOP;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'session_templates_kind_known') THEN
    ALTER TABLE public.session_templates ADD CONSTRAINT session_templates_kind_known
      CHECK (kind IN ('session', 'block'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'post_workout_forms_duration_range') THEN
    ALTER TABLE public.post_workout_forms ADD CONSTRAINT post_workout_forms_duration_range
      CHECK (duration_minutes IS NULL OR duration_minutes BETWEEN 1 AND 600);
  END IF;
END $$;

-- ===========================================
-- SAVING A SESSION KEEPS THE TRAINEE'S LOGS
--
-- exercise_logs.session_exercise_id is ON DELETE SET NULL, and this function
-- used to delete and re-insert every row, so a coach who saved a session again
-- after the trainee had started unlinked everything already logged. It now
-- merges, as the group workout does since 20260922140000: a row is found by
-- the id sent with it, else by its exercise, and updated in place; only a row
-- the coach really removed is deleted.
-- ===========================================

DROP FUNCTION IF EXISTS public.replace_session_exercises(UUID, JSONB);

CREATE OR REPLACE FUNCTION public.replace_session_exercises(
  p_session_id UUID,
  p_exercises JSONB,
  p_blocks JSONB DEFAULT NULL
) RETURNS void
LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  v_elem JSONB;
  v_id UUID;
  v_named UUID[];
  v_kept UUID[] := '{}';
BEGIN
  -- Also the lock two coaches saving at once wait on.
  UPDATE training_sessions SET blocks = NULLIF(p_blocks, 'null'::jsonb) WHERE id = p_session_id;

  -- Rows the caller named: no other element may claim them by exercise.
  SELECT COALESCE(array_agg(tse.id), '{}') INTO v_named
    FROM training_session_exercises tse
    JOIN jsonb_array_elements(p_exercises) AS e
      ON e->>'id' = tse.id::text AND e->>'exercise_id' = tse.exercise_id::text
   WHERE tse.session_id = p_session_id;

  FOR v_elem IN
    SELECT e.value FROM jsonb_array_elements(p_exercises) WITH ORDINALITY AS e(value, n) ORDER BY e.n
  LOOP
    v_id := NULL;
    SELECT tse.id INTO v_id
      FROM training_session_exercises tse
     WHERE tse.session_id = p_session_id
       AND tse.exercise_id = (v_elem->>'exercise_id')::uuid
       AND NOT (tse.id = ANY (v_kept))
       AND (tse.id::text = v_elem->>'id' OR NOT (tse.id = ANY (v_named)))
     ORDER BY (tse.id::text IS NOT DISTINCT FROM v_elem->>'id') DESC, tse.order_index
     LIMIT 1;

    IF v_id IS NULL THEN
      INSERT INTO training_session_exercises (session_id, exercise_id)
        VALUES (p_session_id, (v_elem->>'exercise_id')::uuid)
        RETURNING id INTO v_id;
    END IF;

    UPDATE training_session_exercises SET
      order_index = (v_elem->>'order_index')::int,
      target_sets = NULLIF(v_elem->>'target_sets', '')::int,
      target_reps_he = NULLIF(v_elem->>'target_reps_he', ''),
      target_load_he = NULLIF(v_elem->>'target_load_he', ''),
      notes_he = NULLIF(v_elem->>'notes_he', ''),
      target_reps = NULLIF(v_elem->>'target_reps', '')::int,
      target_weight_kg = NULLIF(v_elem->>'target_weight_kg', '')::numeric,
      target_duration_seconds = NULLIF(v_elem->>'target_duration_seconds', '')::int,
      target_distance_m = NULLIF(v_elem->>'target_distance_m', '')::int,
      block_index = COALESCE((v_elem->>'block_index')::smallint, 0),
      tempo = NULLIF(v_elem->>'tempo', ''),
      rest_seconds = NULLIF(v_elem->>'rest_seconds', '')::int
    WHERE id = v_id;

    v_kept := v_kept || v_id;
  END LOOP;

  DELETE FROM training_session_exercises
   WHERE session_id = p_session_id AND NOT (id = ANY (v_kept));
END $$;

REVOKE ALL ON FUNCTION public.replace_session_exercises(UUID, JSONB, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.replace_session_exercises(UUID, JSONB, JSONB) TO authenticated, service_role;

-- A template has no logs, so its rows are still replaced as a set.
DROP FUNCTION IF EXISTS public.replace_template_exercises(UUID, JSONB);

CREATE OR REPLACE FUNCTION public.replace_template_exercises(
  p_template_id UUID,
  p_exercises JSONB,
  p_blocks JSONB DEFAULT NULL
) RETURNS void
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  UPDATE session_templates SET blocks = NULLIF(p_blocks, 'null'::jsonb) WHERE id = p_template_id;

  DELETE FROM session_template_exercises WHERE template_id = p_template_id;

  INSERT INTO session_template_exercises
    (template_id, exercise_id, order_index, target_sets, target_reps_he, target_load_he, notes_he,
     target_reps, target_weight_kg, target_duration_seconds, target_distance_m,
     block_index, tempo, rest_seconds)
  SELECT
    p_template_id,
    (elem->>'exercise_id')::uuid,
    (elem->>'order_index')::int,
    NULLIF(elem->>'target_sets', '')::int,
    NULLIF(elem->>'target_reps_he', ''),
    NULLIF(elem->>'target_load_he', ''),
    NULLIF(elem->>'notes_he', ''),
    NULLIF(elem->>'target_reps', '')::int,
    NULLIF(elem->>'target_weight_kg', '')::numeric,
    NULLIF(elem->>'target_duration_seconds', '')::int,
    NULLIF(elem->>'target_distance_m', '')::int,
    COALESCE((elem->>'block_index')::smallint, 0),
    NULLIF(elem->>'tempo', ''),
    NULLIF(elem->>'rest_seconds', '')::int
  FROM jsonb_array_elements(p_exercises) AS elem;
END $$;

REVOKE ALL ON FUNCTION public.replace_template_exercises(UUID, JSONB, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.replace_template_exercises(UUID, JSONB, JSONB) TO authenticated, service_role;

NOTIFY pgrst, 'reload schema';
