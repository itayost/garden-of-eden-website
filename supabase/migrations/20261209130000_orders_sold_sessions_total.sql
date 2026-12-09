-- An order keeps the session count its product had when the order was
-- created, as 20261209120000 did for the validity: a Payment link paid after
-- an Admin changed a Card's sessions still buys what it was sent with.
--
-- orders_snapshot_validity now stamps both columns together, so a stamped
-- validity means the session count was stamped too (null for a Subscription
-- or Term, which have none). Fulfillment reads it through saleSessionsTotal();
-- a manual Card's own terms_sessions_total still wins.
--
-- Orders created after 20261209120000 and before this ran have a stamped
-- validity but no session count; the update below gives them the product's
-- (minutes apart, so the same). Older orders have neither and fall back to the
-- product, as before. Safe to rerun.

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS sold_sessions_total integer
  CHECK (sold_sessions_total IS NULL OR sold_sessions_total > 0);

COMMENT ON COLUMN public.orders.sold_sessions_total IS
  'plan_products.sessions_total when the order was created, stamped with sold_duration_days (trigger orders_snapshot_validity).';

CREATE OR REPLACE FUNCTION public.orders_snapshot_validity()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.sold_duration_days IS NULL THEN
    SELECT p.duration_days, p.sessions_total
    INTO NEW.sold_duration_days, NEW.sold_sessions_total
    FROM public.plan_products p
    WHERE p.id = NEW.product_id;
  END IF;
  RETURN NEW;
END;
$$;

UPDATE public.orders o
SET sold_sessions_total = p.sessions_total
FROM public.plan_products p
WHERE p.id = o.product_id
  AND o.sold_duration_days IS NOT NULL
  AND o.sold_sessions_total IS NULL
  AND p.sessions_total IS NOT NULL;

REVOKE EXECUTE ON FUNCTION public.orders_snapshot_validity() FROM PUBLIC, anon, authenticated;
