-- ===========================================
-- A video link per exercise (owner, 2026-12-10; stage 3 of the online track,
-- plan https://claude.ai/artifact/CQejszRMBkXQN9iHXfUuDc). The workout page
-- shows a play button that opens it. Only YouTube and Vimeo links over https
-- are saved (videoUrlProblem() in src/lib/workouts/video-url.ts); the check
-- below is the database's floor under that rule.
--
-- Run it before the code deploys: the session reads select this column.
-- ===========================================

SET LOCAL lock_timeout = '3s';

ALTER TABLE public.workout_exercises
  ADD COLUMN IF NOT EXISTS video_url TEXT
  CONSTRAINT workout_exercises_video_url_https
  CHECK (video_url IS NULL OR (length(video_url) <= 500 AND video_url LIKE 'https://%'));

COMMENT ON COLUMN public.workout_exercises.video_url IS
  'A YouTube or Vimeo link the workout page opens. See src/lib/workouts/video-url.ts.';
