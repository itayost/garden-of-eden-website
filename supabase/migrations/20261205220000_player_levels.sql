-- Player levels, step 1: the points ledger and the weekly streak.
--
-- player_points is append-only: one row per Trainee, kind and source, written
-- only by the nightly job (and, later, the Assessment goal check). A row is
-- never updated or deleted by the app; a Trainee's total is the sum of rows.
-- player_level_status keeps each Trainee's streak after the last finished
-- week and last night's view of the week in progress. player_level_weeks
-- records each week the job finished, so a rerun skips it.
--
-- All three are read and written only by server code with the service role:
-- RLS is on with no policies, and anon and authenticated have no grants.
-- Safe to rerun.

CREATE TABLE IF NOT EXISTS public.player_points (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trainee_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('training', 'goal', 'all_goals', 'personal_best', 'mission', 'all_missions')),
  source text NOT NULL CHECK (length(source) BETWEEN 1 AND 200),
  points integer NOT NULL CHECK (points >= 0),
  earned_on date NOT NULL,
  detail jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT player_points_once UNIQUE (trainee_id, kind, source)
);

CREATE INDEX IF NOT EXISTS player_points_trainee_idx ON public.player_points (trainee_id, earned_on);

CREATE TABLE IF NOT EXISTS public.player_level_status (
  trainee_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  -- The streak after through_week, the last finished week counted for this Trainee.
  streak_weeks integer NOT NULL DEFAULT 0 CHECK (streak_weeks >= 0),
  through_week date,
  -- Last night's view of the week in progress: its target and the Arbox
  -- entrance days so far (Roster rows are read live by the card).
  week_start date,
  week_target integer NOT NULL DEFAULT 1 CHECK (week_target >= 1),
  week_arbox_dates date[] NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.player_level_weeks (
  week_start date PRIMARY KEY,
  trainees integer NOT NULL DEFAULT 0,
  rows_written integer NOT NULL DEFAULT 0,
  finished_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS player_level_status_updated_at ON public.player_level_status;
CREATE TRIGGER player_level_status_updated_at
  BEFORE UPDATE ON public.player_level_status
  FOR EACH ROW EXECUTE FUNCTION public.set_row_updated_at();

ALTER TABLE public.player_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_level_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_level_weeks ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.player_points FROM anon, authenticated;
REVOKE ALL ON public.player_level_status FROM anon, authenticated;
REVOKE ALL ON public.player_level_weeks FROM anon, authenticated;
