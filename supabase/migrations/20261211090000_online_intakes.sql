-- ===========================================
-- The online intake questionnaire (owner, 2026-12-10; stage 2 of the online
-- track, plan https://claude.ai/artifact/CQejszRMBkXQN9iHXfUuDc).
--
-- One row per trainee: the answers on the version of the questions they were
-- given (content/online-intake.ts), the typed signatures, and why a doctor's
-- clearance is needed (doctorReasons() in src/features/online-intake/lib).
-- Staff in the trainee's branches mark the clearance (owner, 2026-12-10:
-- admins and online coaches) and that they read it; nothing is uploaded,
-- because the storage bucket is public.
--
-- Read and written only by server code with the service role: RLS on, no
-- policies, no grants. The answers hold medical details.
-- ===========================================

SET LOCAL lock_timeout = '3s';

CREATE TABLE IF NOT EXISTS public.online_intakes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trainee_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  version TEXT NOT NULL,
  answers JSONB NOT NULL CHECK (jsonb_typeof(answers) = 'object'),
  doctor_reasons TEXT[] NOT NULL DEFAULT '{}',
  player_signature TEXT NOT NULL CHECK (length(btrim(player_signature)) BETWEEN 2 AND 120),
  parent_signature TEXT CHECK (parent_signature IS NULL OR length(btrim(parent_signature)) BETWEEN 2 AND 120),
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  doctor_cleared_at TIMESTAMPTZ,
  doctor_cleared_by UUID REFERENCES public.profiles(id),
  doctor_clearance_note TEXT CHECK (doctor_clearance_note IS NULL OR length(doctor_clearance_note) <= 500),
  read_at TIMESTAMPTZ,
  read_by UUID REFERENCES public.profiles(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT online_intakes_clearance_whole CHECK ((doctor_cleared_at IS NULL) = (doctor_cleared_by IS NULL)),
  CONSTRAINT online_intakes_read_whole CHECK ((read_at IS NULL) = (read_by IS NULL))
);

COMMENT ON TABLE public.online_intakes IS
  'The online intake questionnaire, one per trainee. Service role only. See src/features/online-intake/.';

ALTER TABLE public.online_intakes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.online_intakes FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.online_intakes_touch()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS online_intakes_touch ON public.online_intakes;
CREATE TRIGGER online_intakes_touch
  BEFORE UPDATE ON public.online_intakes
  FOR EACH ROW EXECUTE FUNCTION public.online_intakes_touch();

-- The doctor's clearance mark is recorded in activity_logs. The list below is
-- production's as of 2026-12-10 plus the new action.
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
  'online_intake_doctor_cleared'
));

-- The whole intake in one transaction, so it is never half saved: the intake
-- row, then what it writes to the places that already hold it (intakeWrites()
-- builds p_writes): the profile's empty birth date, club and position, the
-- nutrition form when the trainee has none (one per trainee, unique
-- user_id), and the next game when none is declared. Raises not_trainee or
-- already_sent.
CREATE OR REPLACE FUNCTION public.submit_online_intake(
  p_trainee UUID,
  p_version TEXT,
  p_answers JSONB,
  p_doctor_reasons TEXT[],
  p_player_signature TEXT,
  p_parent_signature TEXT,
  p_writes JSONB
)
RETURNS UUID
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_id UUID;
  v_profile JSONB := p_writes -> 'profile';
  v_nutrition JSONB := p_writes -> 'nutrition';
  v_game JSONB := p_writes -> 'nextGame';
BEGIN
  PERFORM 1 FROM profiles
    WHERE id = p_trainee AND role = 'trainee' AND deleted_at IS NULL
    FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'not_trainee';
  END IF;

  INSERT INTO online_intakes
    (trainee_id, version, answers, doctor_reasons, player_signature, parent_signature)
  VALUES
    (p_trainee, p_version, p_answers, coalesce(p_doctor_reasons, '{}'), p_player_signature, p_parent_signature)
  ON CONFLICT (trainee_id) DO NOTHING
  RETURNING id INTO v_id;
  IF v_id IS NULL THEN
    RAISE EXCEPTION 'already_sent';
  END IF;

  UPDATE profiles SET
    birthdate = coalesce(birthdate, (v_profile ->> 'birthdate')::date),
    club = coalesce(nullif(btrim(club), ''), v_profile ->> 'club'),
    position = coalesce(position, v_profile ->> 'position')
  WHERE id = p_trainee;

  IF jsonb_typeof(v_nutrition) = 'object' THEN
    INSERT INTO nutrition_forms
      (user_id, height, weight, allergies, additional_comments, chronic_conditions, conditions_details,
       medications, medications_list, previous_counseling)
    VALUES
      (p_trainee,
       (v_nutrition ->> 'height')::numeric,
       (v_nutrition ->> 'weight')::numeric,
       (v_nutrition ->> 'allergies')::boolean,
       v_nutrition ->> 'additional_comments',
       (v_nutrition ->> 'chronic_conditions')::boolean,
       v_nutrition ->> 'conditions_details',
       v_nutrition ->> 'medications',
       v_nutrition ->> 'medications_list',
       (v_nutrition ->> 'previous_counseling')::boolean)
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  IF jsonb_typeof(v_game) = 'object' THEN
    INSERT INTO trainee_next_games (user_id, game_date, opponent)
    VALUES (p_trainee, (v_game ->> 'game_date')::date, v_game ->> 'opponent')
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_online_intake(UUID, TEXT, JSONB, TEXT[], TEXT, TEXT, JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_online_intake(UUID, TEXT, JSONB, TEXT[], TEXT, TEXT, JSONB) TO service_role;
REVOKE ALL ON FUNCTION public.online_intakes_touch() FROM PUBLIC, anon, authenticated;
