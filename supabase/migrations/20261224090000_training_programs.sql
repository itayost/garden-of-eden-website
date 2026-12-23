-- ===========================================
-- TRAINING PROGRAMS OF SEVERAL WEEKS (online programs, stage 3)
--
-- trainee_programs is a frame of whole weeks (Sunday to Saturday) over a
-- Trainee's workouts: a name, a goal, how long and on which days. The
-- workouts stay what they are, training_sessions with no Slot, and belong to
-- the program whose weeks hold their day; nothing links the two, so a workout
-- built before the program, or after it was deleted, is never lost.
--
-- program_templates is a whole program kept for reuse. Its workouts are
-- session_templates rows of kind 'program_day', so their exercises keep the
-- foreign key to the library.
--
-- Everything is added beside what exists, so the site that is live now goes
-- on working on top of this.
-- ===========================================

SET LOCAL lock_timeout = '3s';

CREATE TABLE IF NOT EXISTS public.trainee_programs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trainee_id      UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name            TEXT NOT NULL CHECK (btrim(name) <> '' AND char_length(name) <= 100),
  goal            TEXT CHECK (char_length(goal) <= 200),
  -- The first day of training; week 1 is the Sunday to Saturday around it.
  starts_on       DATE NOT NULL,
  weeks           SMALLINT NOT NULL CHECK (weeks BETWEEN 1 AND 16),
  -- 0 is Sunday.
  training_days   SMALLINT[] NOT NULL CHECK (training_days <@ ARRAY[0, 1, 2, 3, 4, 5, 6]::SMALLINT[]),
  -- One text a week, for the staff.
  week_notes      JSONB NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(week_notes) = 'array'),
  -- What an empty training day opens with.
  starts_from     TEXT NOT NULL DEFAULT 'blank' CHECK (starts_from IN ('sections', 'blank')),
  created_by      UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_by_name TEXT NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_trainee_programs_trainee ON public.trainee_programs (trainee_id, starts_on);
CREATE INDEX IF NOT EXISTS idx_trainee_programs_created_by ON public.trainee_programs (created_by);

CREATE TABLE IF NOT EXISTS public.program_templates (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL CHECK (btrim(name) <> '' AND char_length(name) <= 100),
  goal            TEXT CHECK (char_length(goal) <= 200),
  weeks           SMALLINT NOT NULL CHECK (weeks BETWEEN 1 AND 16),
  days_per_week   SMALLINT NOT NULL CHECK (days_per_week BETWEEN 1 AND 7),
  week_notes      JSONB NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(week_notes) = 'array'),
  starts_from     TEXT NOT NULL DEFAULT 'blank' CHECK (starts_from IN ('sections', 'blank')),
  created_by      UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_by_name TEXT NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_program_templates_created_by ON public.program_templates (created_by);

-- Server code only, behind the staff and branch checks.
ALTER TABLE public.trainee_programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.program_templates ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.trainee_programs, public.program_templates FROM anon, authenticated;
GRANT ALL ON public.trainee_programs, public.program_templates TO service_role;

-- NULL = the label the next game gives the day; set = what the coach chose.
ALTER TABLE public.training_sessions ADD COLUMN IF NOT EXISTS day_label TEXT;

ALTER TABLE public.session_templates
  ADD COLUMN IF NOT EXISTS program_template_id UUID REFERENCES public.program_templates(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS week_index SMALLINT,
  ADD COLUMN IF NOT EXISTS day_index  SMALLINT;

ALTER TABLE public.session_templates DROP CONSTRAINT IF EXISTS session_templates_kind_known;
ALTER TABLE public.session_templates ADD CONSTRAINT session_templates_kind_known
  CHECK (kind IN ('session', 'block', 'program_day'));

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'training_sessions_day_label_known') THEN
    ALTER TABLE public.training_sessions ADD CONSTRAINT training_sessions_day_label_known
      CHECK (day_label IN ('MD-5', 'MD-4', 'MD-3', 'MD-2', 'MD-1', 'MD', 'MD+1', 'MD+2'));
  END IF;
  -- A program's workout has its place in the program; nothing else has one.
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'session_templates_program_day_place') THEN
    ALTER TABLE public.session_templates ADD CONSTRAINT session_templates_program_day_place CHECK (
      CASE WHEN kind = 'program_day'
        THEN program_template_id IS NOT NULL AND week_index BETWEEN 0 AND 15 AND day_index BETWEEN 0 AND 6
          AND week_index IS NOT NULL AND day_index IS NOT NULL
        ELSE program_template_id IS NULL AND week_index IS NULL AND day_index IS NULL
      END);
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS session_templates_program_day_key
  ON public.session_templates (program_template_id, week_index, day_index)
  WHERE program_template_id IS NOT NULL;

-- ===========================================
-- save_trainee_program: everything one press of "שמירה" changed, or nothing.
--
-- p_program: the frame (id null = a new one); NULL when the weeks shown are
-- in no program. p_days: the changed days, each saved like a single session
-- (replace_session_exercises, which keeps the trainee's logs). p_removed:
-- sessions whose day the coach emptied.
-- Refusals: program_overlap, program_missing, session_completed.
-- ===========================================
CREATE OR REPLACE FUNCTION public.save_trainee_program(
  p_trainee_id UUID,
  p_program JSONB,
  p_days JSONB,
  p_removed UUID[],
  p_builder UUID,
  p_builder_name TEXT
) RETURNS JSONB
LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  v_program UUID;
  v_starts DATE;
  v_first DATE;
  v_weeks INT;
  v_day JSONB;
  v_session UUID;
  v_saved JSONB := '[]';
BEGIN
  -- One save at a time for a trainee, so two coaches cannot open two programs
  -- on the same weeks or two sessions on the same day.
  PERFORM pg_advisory_xact_lock(hashtextextended('trainee_program:' || p_trainee_id::text, 0));

  IF p_program IS NOT NULL AND p_program <> 'null'::jsonb THEN
    v_program := (p_program->>'id')::uuid;
    v_starts := (p_program->>'starts_on')::date;
    v_first := v_starts - EXTRACT(DOW FROM v_starts)::int;
    v_weeks := (p_program->>'weeks')::int;

    IF EXISTS (
      SELECT 1 FROM trainee_programs tp
       WHERE tp.trainee_id = p_trainee_id
         AND tp.id IS DISTINCT FROM v_program
         AND tp.starts_on - EXTRACT(DOW FROM tp.starts_on)::int < v_first + v_weeks * 7
         AND v_first < tp.starts_on - EXTRACT(DOW FROM tp.starts_on)::int + tp.weeks * 7
    ) THEN
      RAISE EXCEPTION 'program_overlap';
    END IF;

    IF v_program IS NULL THEN
      INSERT INTO trainee_programs
        (trainee_id, name, goal, starts_on, weeks, training_days, week_notes, starts_from, created_by, created_by_name)
      VALUES
        (p_trainee_id, p_program->>'name', NULLIF(p_program->>'goal', ''), v_starts, v_weeks,
         ARRAY(SELECT d::smallint FROM jsonb_array_elements_text(p_program->'training_days') AS d ORDER BY 1),
         p_program->'week_notes', p_program->>'starts_from', p_builder, p_builder_name)
      RETURNING id INTO v_program;
    ELSE
      UPDATE trainee_programs SET
        name = p_program->>'name',
        goal = NULLIF(p_program->>'goal', ''),
        starts_on = v_starts,
        weeks = v_weeks,
        training_days = ARRAY(SELECT d::smallint FROM jsonb_array_elements_text(p_program->'training_days') AS d ORDER BY 1),
        week_notes = p_program->'week_notes',
        starts_from = p_program->>'starts_from',
        updated_at = now()
      WHERE id = v_program AND trainee_id = p_trainee_id;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'program_missing';
      END IF;
    END IF;
  END IF;

  IF EXISTS (
    SELECT 1 FROM training_sessions
     WHERE id = ANY (p_removed) AND trainee_id = p_trainee_id AND completed_at IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'session_completed';
  END IF;
  DELETE FROM training_sessions
   WHERE id = ANY (p_removed) AND trainee_id = p_trainee_id AND slot_id IS NULL;

  FOR v_day IN SELECT e.value FROM jsonb_array_elements(p_days) AS e LOOP
    -- The newest of the day, as every reader takes it: a deleted Slot can
    -- leave a second session behind.
    v_session := NULL;
    SELECT id INTO v_session FROM training_sessions
     WHERE trainee_id = p_trainee_id
       AND session_date = (v_day->>'session_date')::date
       AND slot_id IS NULL
     ORDER BY created_at DESC
     LIMIT 1;

    IF v_session IS NULL THEN
      INSERT INTO training_sessions (trainee_id, session_date, built_by, built_by_name)
        VALUES (p_trainee_id, (v_day->>'session_date')::date, p_builder, p_builder_name)
        RETURNING id INTO v_session;
    END IF;

    PERFORM replace_session_exercises(v_session, v_day->'exercises', v_day->'blocks');

    UPDATE training_sessions SET
      built_by = p_builder,
      built_by_name = p_builder_name,
      day_label = v_day->>'day_label',
      slot_workout_synced_at = NULL
    WHERE id = v_session;

    v_saved := v_saved || jsonb_build_object(
      'date', v_day->>'session_date',
      'session_id', v_session,
      'rows', (
        SELECT COALESCE(jsonb_agg(jsonb_build_object('id', tse.id, 'exerciseId', tse.exercise_id) ORDER BY tse.order_index), '[]')
          FROM training_session_exercises tse WHERE tse.session_id = v_session
      ));
  END LOOP;

  RETURN jsonb_build_object('program_id', v_program, 'days', v_saved);
END $$;

REVOKE ALL ON FUNCTION public.save_trainee_program(UUID, JSONB, JSONB, UUID[], UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_trainee_program(UUID, JSONB, JSONB, UUID[], UUID, TEXT) TO service_role;

-- ===========================================
-- save_program_template: a whole program template, its workouts replaced as a
-- set (a template has no logs to keep). p_template->>'id' null = a new one.
-- ===========================================
CREATE OR REPLACE FUNCTION public.save_program_template(
  p_template JSONB,
  p_days JSONB,
  p_builder UUID,
  p_builder_name TEXT
) RETURNS UUID
LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  v_id UUID := (p_template->>'id')::uuid;
  v_day JSONB;
  v_day_id UUID;
BEGIN
  IF v_id IS NULL THEN
    INSERT INTO program_templates (name, goal, weeks, days_per_week, week_notes, starts_from, created_by, created_by_name)
    VALUES (p_template->>'name', NULLIF(p_template->>'goal', ''), (p_template->>'weeks')::smallint,
            (p_template->>'days_per_week')::smallint, p_template->'week_notes', p_template->>'starts_from',
            p_builder, p_builder_name)
    RETURNING id INTO v_id;
  ELSE
    UPDATE program_templates SET
      name = p_template->>'name',
      goal = NULLIF(p_template->>'goal', ''),
      weeks = (p_template->>'weeks')::smallint,
      days_per_week = (p_template->>'days_per_week')::smallint,
      week_notes = p_template->'week_notes',
      starts_from = p_template->>'starts_from',
      updated_at = now()
    WHERE id = v_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'template_missing';
    END IF;
    DELETE FROM session_templates WHERE program_template_id = v_id;
  END IF;

  FOR v_day IN SELECT e.value FROM jsonb_array_elements(p_days) AS e LOOP
    INSERT INTO session_templates (name, kind, program_template_id, week_index, day_index, created_by, created_by_name)
    VALUES (
      format('שבוע %s, אימון %s', (v_day->>'week_index')::int + 1, (v_day->>'day_index')::int + 1),
      'program_day', v_id, (v_day->>'week_index')::smallint, (v_day->>'day_index')::smallint, p_builder, p_builder_name)
    RETURNING id INTO v_day_id;
    PERFORM replace_template_exercises(v_day_id, v_day->'exercises', v_day->'blocks');
  END LOOP;

  RETURN v_id;
END $$;

REVOKE ALL ON FUNCTION public.save_program_template(JSONB, JSONB, UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_program_template(JSONB, JSONB, UUID, TEXT) TO service_role;

NOTIFY pgrst, 'reload schema';
