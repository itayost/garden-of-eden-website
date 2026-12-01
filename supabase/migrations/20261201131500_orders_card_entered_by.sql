-- A card typed by an Admin on the parent's behalf (staff card entry).
--
-- Expand only. Apply BEFORE deploying the code that writes these columns;
-- the code only writes them once STAFF_CARD_ENTRY=on.
--
-- card_entered_by names the Admin who typed the parent's card on Pelecard's
-- page while the parent was on the phone; such an order is also a Payment
-- link order (payment_link_by is the same Admin), so it closes older links,
-- names the Plan's created_by and shows with the links in the income report.
-- card_entry_consent_at is when that Admin confirmed the parent agreed to the
-- charge on the phone. No card data is ever stored.

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS card_entered_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS card_entry_consent_at timestamptz;

COMMENT ON COLUMN public.orders.card_entered_by IS
  'The Admin who typed the parent''s card on Pelecard''s page on their behalf; NULL when the parent paid themselves.';
COMMENT ON COLUMN public.orders.card_entry_consent_at IS
  'When the Admin confirmed the parent agreed to this charge on the phone; set with card_entered_by.';

ALTER TABLE public.orders
  ADD CONSTRAINT orders_card_entry_consent CHECK (card_entered_by IS NULL OR card_entry_consent_at IS NOT NULL) NOT VALID;
ALTER TABLE public.orders VALIDATE CONSTRAINT orders_card_entry_consent;

-- Starting a staff card entry is logged as its own action (the list as of
-- 20261122120000_course_access_by_training.sql, plus card_entry_started).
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
  'plays_up_changed', 'course_access_mark_changed'
]::text[]));
