-- An order keeps the validity its product had when the order was created, so
-- a Payment link (or any order paid later) is fulfilled on the terms it was
-- sent with, not on a catalog change made before the parent paid.
--
-- orders.sold_duration_days is filled by a BEFORE INSERT trigger from
-- plan_products.duration_days, so every insert path (/join, staff sales,
-- Payment links, Arbox imports) gets it without code changes. Fulfillment
-- uses it ahead of the product's current value; a manual Card's own
-- terms_duration_days still wins over both.
--
-- No backfill: when this ran there were no open unpaid orders, so older rows
-- stay null and fall back to the product, as before. Safe to rerun.

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS sold_duration_days integer
  CHECK (sold_duration_days IS NULL OR sold_duration_days > 0);

COMMENT ON COLUMN public.orders.sold_duration_days IS
  'plan_products.duration_days when the order was created (trigger orders_snapshot_validity). Null on orders from before 2026-12-09.';

CREATE OR REPLACE FUNCTION public.orders_snapshot_validity()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.sold_duration_days IS NULL THEN
    SELECT p.duration_days INTO NEW.sold_duration_days
    FROM public.plan_products p
    WHERE p.id = NEW.product_id;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.orders_snapshot_validity() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS orders_snapshot_validity ON public.orders;
CREATE TRIGGER orders_snapshot_validity
  BEFORE INSERT ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.orders_snapshot_validity();
