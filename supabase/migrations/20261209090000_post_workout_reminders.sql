-- Post-workout form reminders: one row per Trainee per Israel day, written by
-- /api/cron/post-workout-reminders before the WhatsApp goes out. The unique
-- key is the claim, so two runs never send the same reminder twice; the row
-- then keeps the WhatsApp message id or why nothing was sent.
--
-- Read and written only by server code with the service role: RLS is on with
-- no policies, and anon and authenticated have no grants. Safe to rerun.

CREATE TABLE IF NOT EXISTS public.post_workout_reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trainee_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reminder_date date NOT NULL,
  -- The coach whose shift end or Shift report made the reminder due.
  trainer_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  claimed_at timestamptz NOT NULL DEFAULT now(),
  message_id text,
  skip_reason text CHECK (skip_reason IS NULL OR length(skip_reason) <= 500),
  CONSTRAINT post_workout_reminders_once UNIQUE (trainee_id, reminder_date)
);

CREATE INDEX IF NOT EXISTS post_workout_reminders_date_idx ON public.post_workout_reminders (reminder_date);

ALTER TABLE public.post_workout_reminders ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.post_workout_reminders FROM anon, authenticated;
