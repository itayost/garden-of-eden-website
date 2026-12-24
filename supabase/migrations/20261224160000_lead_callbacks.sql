-- "Call this lead back" reminders: the day, the hour if one was named, what to
-- remember, and who set it. One open reminder per lead, so it lives on the
-- lead's own row; closing it empties the five columns together.
--
-- Expand only: nullable columns, no existing row changes. Apply this BEFORE
-- deploying the code, which reads and writes them. The columns follow the
-- table's own access: staff only (admin_trainer_all). Safe to run twice.

SET LOCAL lock_timeout = '3s';

ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS callback_on date,
  ADD COLUMN IF NOT EXISTS callback_time time,
  ADD COLUMN IF NOT EXISTS callback_note text,
  ADD COLUMN IF NOT EXISTS callback_set_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS callback_set_at timestamptz;

ALTER TABLE public.leads DROP CONSTRAINT IF EXISTS leads_callback_whole;
ALTER TABLE public.leads ADD CONSTRAINT leads_callback_whole CHECK (
  (callback_on IS NOT NULL AND callback_set_at IS NOT NULL)
  OR (
    callback_on IS NULL
    AND callback_time IS NULL
    AND callback_note IS NULL
    AND callback_set_by IS NULL
    AND callback_set_at IS NULL
  )
);

ALTER TABLE public.leads DROP CONSTRAINT IF EXISTS leads_callback_note_length;
ALTER TABLE public.leads ADD CONSTRAINT leads_callback_note_length
  CHECK (callback_note IS NULL OR char_length(callback_note) BETWEEN 1 AND 200);

COMMENT ON COLUMN public.leads.callback_on IS
  'Israel day staff promised to call the lead back; null when no reminder is open.';
COMMENT ON COLUMN public.leads.callback_time IS
  'Israel wall-clock hour of the reminder; null when only a day was named.';
