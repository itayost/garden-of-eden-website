-- The coach's own free-text notes, the last field of the shift report.
-- Optional; the form caps it at 2000 characters like every other text field.
--
-- Apply BEFORE deploying the code that writes it (the form sends the column).
-- Additive and safe for the code running today.

ALTER TABLE trainer_shift_reports
  ADD COLUMN IF NOT EXISTS trainer_notes text;

ALTER TABLE trainer_shift_reports
  DROP CONSTRAINT IF EXISTS trainer_shift_reports_trainer_notes_length;

ALTER TABLE trainer_shift_reports
  ADD CONSTRAINT trainer_shift_reports_trainer_notes_length
  CHECK (trainer_notes IS NULL OR char_length(trainer_notes) <= 2000);

COMMENT ON COLUMN trainer_shift_reports.trainer_notes IS
  'Free-text notes from the coach at the end of the shift report. Staff only; not read by the weekly or player reports.';
