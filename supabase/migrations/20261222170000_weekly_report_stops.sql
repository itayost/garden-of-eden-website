-- Weekly report stops: Trainees whose family asked not to get the Weekly
-- report any more, as the terms allow at any time. A row is the stop; deleting
-- it starts the reports again. "התגעגענו" stops with them.
--
-- Read and written only by server code with the service role: RLS is on with
-- no policies, and anon and authenticated have no grants. Safe to rerun.

CREATE TABLE IF NOT EXISTS public.weekly_report_stops (
  trainee_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  stopped_at timestamptz NOT NULL DEFAULT now(),
  -- The staff member who recorded the request.
  stopped_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL
);

ALTER TABLE public.weekly_report_stops ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.weekly_report_stops FROM anon, authenticated;

-- The stop is logged on the Trainee: the action joins the allowed list.
ALTER TABLE public.activity_logs DROP CONSTRAINT IF EXISTS activity_logs_action_check;
ALTER TABLE public.activity_logs ADD CONSTRAINT activity_logs_action_check CHECK (action IN (
  'user_created',
  'user_updated',
  'user_activated',
  'user_deactivated',
  'user_deleted',
  'bulk_users_created',
  'role_changed',
  'profile_updated',
  'avatar_updated',
  'avatar_cleared',
  'stats_created',
  'stats_updated',
  'assessment_created',
  'assessment_updated',
  'assessment_deleted',
  'shift_change_request_created',
  'shift_change_request_approved',
  'shift_change_request_rejected',
  'shift_change_request_cancelled',
  'access_override_changed',
  'measurement_created',
  'measurement_updated',
  'measurement_deleted',
  'plan_granted',
  'invoice_issued',
  'plan_voided',
  'plan_cancelled',
  'plan_ended_early',
  'payment_link_created',
  'card_entry_started',
  'slot_called_off',
  'slot_called_off_cleared',
  'age_group_override_changed',
  'plays_up_changed',
  'course_access_mark_changed',
  'view_as_started',
  'view_as_ended',
  'online_intake_doctor_cleared',
  'weekly_report_stop_changed'
));
