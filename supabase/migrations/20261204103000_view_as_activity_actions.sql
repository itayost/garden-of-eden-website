-- View as player: opening and closing a staff member's read-only view of the
-- trainee area are logged on the Trainee's activity log.
--
-- Expand only. Apply BEFORE deploying the code: opening a view refuses when
-- its log row cannot be written, so without this the button only shows an
-- error.
--
-- The list as of 20261201131500_orders_card_entered_by.sql, plus
-- view_as_started and view_as_ended.
ALTER TABLE public.activity_logs DROP CONSTRAINT activity_logs_action_check;
ALTER TABLE public.activity_logs ADD CONSTRAINT activity_logs_action_check CHECK (action = ANY (ARRAY[
  'user_created', 'user_updated', 'user_activated', 'user_deactivated', 'user_deleted',
  'bulk_users_created', 'role_changed', 'profile_updated', 'avatar_updated', 'avatar_cleared',
  'stats_created', 'stats_updated', 'assessment_created', 'assessment_updated', 'assessment_deleted',
  'shift_change_request_created', 'shift_change_request_approved', 'shift_change_request_rejected',
  'shift_change_request_cancelled', 'access_override_changed',
  'measurement_created', 'measurement_updated', 'measurement_deleted',
  'plan_granted', 'invoice_issued',
  'plan_voided', 'plan_cancelled', 'plan_ended_early', 'payment_link_created', 'card_entry_started',
  'slot_called_off', 'slot_called_off_cleared', 'age_group_override_changed',
  'plays_up_changed', 'course_access_mark_changed',
  'view_as_started', 'view_as_ended'
]::text[]));
