-- What ties an online order to the Meta ad that brought the parent: the
-- pixel's two cookies, the address and the browser of the checkout. Written
-- by /join while purchases are reported to Meta, read once when the order is
-- paid, then deleted; an unpaid order's row is deleted after 30 days.
--
-- Read and written only by server code with the service role: RLS is on with
-- no policies, and anon and authenticated have no grants. Safe to rerun.

CREATE TABLE IF NOT EXISTS public.order_ad_signals (
  order_id uuid PRIMARY KEY REFERENCES public.orders(id) ON DELETE CASCADE,
  fbp text CHECK (length(fbp) <= 600),
  fbc text CHECK (length(fbc) <= 600),
  client_ip text CHECK (length(client_ip) <= 45),
  user_agent text NOT NULL CHECK (length(user_agent) <= 500),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS order_ad_signals_created_idx ON public.order_ad_signals (created_at);

ALTER TABLE public.order_ad_signals ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.order_ad_signals FROM anon, authenticated;
