-- What Meta was told about each lead of its forms: that it came in, that it
-- turned serious, that it became a customer. One row per lead and stage, so a
-- stage is reported once. Read and written only by server code with the
-- service role: RLS is on with no policies, and anon and authenticated have no
-- grants.
--
-- leads.closed_at: when staff marked the lead closed, which nothing kept until
-- now and Meta needs with the report. The database stamps it on every path.
--
-- Safe to rerun.

CREATE TABLE IF NOT EXISTS public.meta_lead_stages (
  meta_lead_id text NOT NULL REFERENCES public.meta_leads(id) ON DELETE CASCADE,
  stage text NOT NULL CHECK (stage IN ('lead', 'serious_lead', 'customer')),
  -- When the lead reached the stage, as Meta was told.
  reached_at timestamptz NOT NULL,
  sent_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (meta_lead_id, stage)
);

ALTER TABLE public.meta_lead_stages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.meta_lead_stages FROM anon, authenticated;

ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS closed_at timestamptz;

CREATE OR REPLACE FUNCTION public.leads_stamp_closed_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.status <> 'closed' THEN
    NEW.closed_at := NULL;
  ELSIF TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM NEW.status THEN
    NEW.closed_at := now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS leads_stamp_closed_at ON public.leads;
CREATE TRIGGER leads_stamp_closed_at
  BEFORE INSERT OR UPDATE ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.leads_stamp_closed_at();

-- Leads of Meta's forms that were closed before this ran: their last change is
-- the closest time there is.
UPDATE public.leads
SET closed_at = updated_at
WHERE status = 'closed'
  AND closed_at IS NULL
  AND id IN (SELECT lead_id FROM public.meta_leads);
