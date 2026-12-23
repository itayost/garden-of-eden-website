-- Every lead a family sent from one of the Page's Meta forms (Instant Forms),
-- by Meta's lead id, with the ad it came from and the row it became on the
-- leads page. It keeps a lead from being read in twice, and holds the lead id
-- Meta needs when a closed deal is reported back.
--
-- Read and written only by server code with the service role: RLS is on with
-- no policies, and anon and authenticated have no grants. Safe to rerun.

CREATE TABLE IF NOT EXISTS public.meta_leads (
  -- Meta's lead id (digits; past what a JavaScript number holds, so text).
  id text PRIMARY KEY CHECK (id ~ '^[0-9]{1,30}$'),
  -- The lead on the leads page; null for a test lead, or once staff deleted it.
  lead_id uuid REFERENCES public.leads(id) ON DELETE SET NULL,
  -- added: this form made the lead; matched: the phone was already on the
  -- leads page (the sheet, staff, an earlier form); test: Meta's test lead.
  outcome text NOT NULL CHECK (outcome IN ('added', 'matched', 'test')),
  form_id text NOT NULL,
  form_name text,
  ad_id text,
  ad_name text,
  adset_id text,
  adset_name text,
  campaign_id text,
  campaign_name text,
  -- fb or ig.
  platform text,
  is_organic boolean NOT NULL DEFAULT false,
  -- When the family sent the form.
  submitted_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS meta_leads_lead_idx ON public.meta_leads (lead_id);

ALTER TABLE public.meta_leads ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.meta_leads FROM anon, authenticated;
