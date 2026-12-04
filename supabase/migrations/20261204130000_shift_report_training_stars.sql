-- Training stars (כוכבי אימון): the one or two trainees a coach picks in each
-- shift report, separate from praise. Player levels read them through
-- coachMarks() (src/lib/shift-report/coach-marks.ts).
--
-- Apply BEFORE deploying the code that writes it (the two-step form sends the
-- column). Additive and safe for the code running today.

ALTER TABLE trainer_shift_reports
  ADD COLUMN IF NOT EXISTS training_star_ids uuid[] NOT NULL DEFAULT '{}';

ALTER TABLE trainer_shift_reports
  DROP CONSTRAINT IF EXISTS trainer_shift_reports_training_stars_max;

ALTER TABLE trainer_shift_reports
  ADD CONSTRAINT trainer_shift_reports_training_stars_max
  CHECK (cardinality(training_star_ids) <= 2);

COMMENT ON COLUMN trainer_shift_reports.training_star_ids IS
  'Training stars: 1 to 2 trainees the coach picked in this report (none in reports before the two-step form). Read by coachMarks().';
