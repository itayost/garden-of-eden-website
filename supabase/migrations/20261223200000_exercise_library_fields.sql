-- The exercise library's new fields: how an exercise moves, how hard it is,
-- what it needs, and what a coach starts from when adding it to a workout.
--
-- Additive only: the code before this migration keeps working on top of it.
-- The keys are listed in src/features/workouts/lib/exercise-options.ts.

ALTER TABLE public.workout_exercises
  ADD COLUMN IF NOT EXISTS movement_pattern     TEXT,
  ADD COLUMN IF NOT EXISTS level                SMALLINT,
  ADD COLUMN IF NOT EXISTS equipment_kinds      TEXT[] NOT NULL DEFAULT '{}',
  -- Free text, like target_reps_he / target_load_he: "8-10", "RPE 7". Used
  -- when the exercise runs on no studio machine; a machine has numbers.
  ADD COLUMN IF NOT EXISTS default_reps_he      TEXT,
  ADD COLUMN IF NOT EXISTS default_load_he      TEXT,
  ADD COLUMN IF NOT EXISTS default_tempo        TEXT,
  ADD COLUMN IF NOT EXISTS default_rest_seconds INTEGER,
  -- Where a seeded row came from, so the seed never adds it twice. NULL for
  -- what staff add.
  ADD COLUMN IF NOT EXISTS library_key          TEXT;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'workout_exercises_movement_pattern_known') THEN
    ALTER TABLE public.workout_exercises ADD CONSTRAINT workout_exercises_movement_pattern_known
      CHECK (movement_pattern IS NULL OR movement_pattern IN (
        'squat', 'hinge', 'lunge', 'hpush', 'vpush', 'hpull', 'vpull', 'carry', 'rot', 'antirot',
        'antiext', 'antilat', 'sprint', 'cod', 'jump', 'land', 'iso', 'mob', 'cardio'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'workout_exercises_level_known') THEN
    ALTER TABLE public.workout_exercises ADD CONSTRAINT workout_exercises_level_known
      CHECK (level IS NULL OR level BETWEEN 1 AND 3);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'workout_exercises_equipment_kinds_known') THEN
    ALTER TABLE public.workout_exercises ADD CONSTRAINT workout_exercises_equipment_kinds_known
      CHECK (equipment_kinds <@ ARRAY[
        'bw', 'bb', 'db', 'kb', 'band', 'mb', 'cable', 'mach', 'trx', 'box', 'cone', 'ladder',
        'hurdle', 'sled', 'bar', 'roller', 'bike', 'rope', 'lm', 'sb', 'trap', 'plate', 'slider']::TEXT[]);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'workout_exercises_text_defaults_bounds') THEN
    ALTER TABLE public.workout_exercises ADD CONSTRAINT workout_exercises_text_defaults_bounds
      CHECK (
        (default_reps_he IS NULL OR char_length(default_reps_he) <= 40)
        AND (default_load_he IS NULL OR char_length(default_load_he) <= 40)
        AND (default_tempo IS NULL OR char_length(default_tempo) <= 20)
        AND (default_rest_seconds IS NULL OR default_rest_seconds BETWEEN 0 AND 3600)
      );
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS workout_exercises_library_key
  ON public.workout_exercises (library_key) WHERE library_key IS NOT NULL;
