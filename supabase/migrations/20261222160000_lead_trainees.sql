-- Which lead became which Trainee. One row per lead and Trainee: a parent may
-- sign up two children, and one family may have a lead row in several tabs.
--
-- The database makes the links itself, by phone, whenever a lead, a Trainee or
-- a paid order is written, so no code path has to remember to. Staff link and
-- unlink by hand on the leads page; what they did always wins.
--
-- Read and written only by server code with the service role: RLS is on with
-- no policies, and anon and authenticated have no grants. Safe to rerun.

CREATE TABLE IF NOT EXISTS public.lead_trainees (
  lead_id uuid NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  -- phone: the database matched the numbers; staff: a person chose it.
  linked_by text NOT NULL CHECK (linked_by IN ('phone', 'staff')),
  linked_by_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  -- Staff unlinked it. The row stays, so the phone match does not bring it back.
  removed_at timestamptz,
  removed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  PRIMARY KEY (lead_id, profile_id)
);

CREATE INDEX IF NOT EXISTS lead_trainees_profile_idx ON public.lead_trainees (profile_id);

ALTER TABLE public.lead_trainees ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lead_trainees FROM anon, authenticated;

-- The phones that lead to a Trainee, as +972XXXXXXXXX: the login phone, the
-- parent's, and that of whoever paid for them. leads.phone has no plus.
-- Three plain reads, so a lookup of one phone uses each table's index.
CREATE OR REPLACE VIEW public.trainee_lead_phones
WITH (security_invoker = true) AS
SELECT p.id AS profile_id, p.phone
FROM public.profiles p
WHERE p.role = 'trainee' AND p.deleted_at IS NULL AND p.phone IS NOT NULL
UNION ALL
SELECT p.id, p.guardian_phone
FROM public.profiles p
WHERE p.role = 'trainee' AND p.deleted_at IS NULL AND p.guardian_phone IS NOT NULL
UNION ALL
SELECT p.id, o.payer_phone
FROM public.orders o
JOIN public.profiles p ON p.id = o.profile_id
WHERE p.role = 'trainee' AND p.deleted_at IS NULL AND o.paid_at IS NOT NULL;

REVOKE ALL ON public.trainee_lead_phones FROM anon, authenticated;

-- The one rule: a lead whose phone is one of a Trainee's phones is linked to
-- them. p_phones are leads' phones (972XXXXXXXXX); null links everything. Never touches a link that exists, so a rerun
-- adds only what is missing. Returns how many links it added.
CREATE OR REPLACE FUNCTION public.link_leads_by_phone(p_phones text[] DEFAULT NULL)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  added integer;
BEGIN
  INSERT INTO public.lead_trainees (lead_id, profile_id, linked_by)
  SELECT DISTINCT l.id, t.profile_id, 'phone'
  FROM public.leads l
  JOIN public.trainee_lead_phones t ON t.phone = '+' || l.phone
  WHERE p_phones IS NULL OR l.phone = ANY (p_phones)
  ON CONFLICT (lead_id, profile_id) DO NOTHING;
  GET DIAGNOSTICS added = ROW_COUNT;
  RETURN added;
END;
$$;

REVOKE ALL ON FUNCTION public.link_leads_by_phone(text[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.link_leads_by_phone(text[]) TO service_role;

-- The triggers. A failure in linking is a warning, never a failed save: a
-- lead, a signup or a payment must go through, and the nightly rerun links
-- what was missed.

CREATE OR REPLACE FUNCTION public.leads_link_trainees()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.phone IS NOT DISTINCT FROM OLD.phone THEN
      RETURN NULL;
    END IF;
    -- Staff corrected the number: links the old one made go, unless they still hold.
    DELETE FROM public.lead_trainees lt
    WHERE lt.lead_id = NEW.id
      AND lt.linked_by = 'phone'
      AND lt.removed_at IS NULL
      AND NOT EXISTS (
        SELECT 1 FROM public.trainee_lead_phones t
        WHERE t.profile_id = lt.profile_id AND t.phone = '+' || NEW.phone
      );
  END IF;
  IF NEW.phone IS NOT NULL THEN
    PERFORM public.link_leads_by_phone(ARRAY[NEW.phone]);
  END IF;
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'lead % was not linked: %', NEW.id, SQLERRM;
  RETURN NULL;
END;
$$;

-- A Trainee's new phone only adds links: a child who got a number of their own
-- is still the child the parent's lead brought.
CREATE OR REPLACE FUNCTION public.profiles_link_leads()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'UPDATE'
    AND NEW.phone IS NOT DISTINCT FROM OLD.phone
    AND NEW.guardian_phone IS NOT DISTINCT FROM OLD.guardian_phone
    AND NEW.role IS NOT DISTINCT FROM OLD.role
    AND NEW.deleted_at IS NOT DISTINCT FROM OLD.deleted_at
  THEN
    RETURN NULL;
  END IF;
  IF NEW.role = 'trainee' AND NEW.deleted_at IS NULL THEN
    PERFORM public.link_leads_by_phone(ARRAY[substr(NEW.phone, 2), substr(NEW.guardian_phone, 2)]);
  END IF;
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'profile % was not linked to its leads: %', NEW.id, SQLERRM;
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.orders_link_leads()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  PERFORM public.link_leads_by_phone(ARRAY[substr(NEW.payer_phone, 2)]);
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'order % was not linked to its leads: %', NEW.id, SQLERRM;
  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.leads_link_trainees() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.profiles_link_leads() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.orders_link_leads() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS leads_link_trainees ON public.leads;
CREATE TRIGGER leads_link_trainees
  AFTER INSERT OR UPDATE OF phone ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.leads_link_trainees();

DROP TRIGGER IF EXISTS profiles_link_leads ON public.profiles;
CREATE TRIGGER profiles_link_leads
  AFTER INSERT OR UPDATE OF phone, guardian_phone, role, deleted_at ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.profiles_link_leads();

DROP TRIGGER IF EXISTS orders_link_leads ON public.orders;
CREATE TRIGGER orders_link_leads
  AFTER INSERT OR UPDATE OF profile_id, paid_at, payer_phone ON public.orders
  FOR EACH ROW WHEN (NEW.profile_id IS NOT NULL AND NEW.paid_at IS NOT NULL)
  EXECUTE FUNCTION public.orders_link_leads();

-- Everything there is today.
SELECT public.link_leads_by_phone();
