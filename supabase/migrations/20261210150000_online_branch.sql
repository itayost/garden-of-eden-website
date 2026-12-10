-- ===========================================
-- The online track (owner, 2026-12-10).
--
-- Remote players are trainees of an online branch: staff scope, the users
-- list and every branch-scoped screen already work for a branch, so the
-- track is a branch with one flag. A trainee only in the online branch sees
-- no assessments, rankings, levels, check-in or booking
-- (src/lib/branches/track.ts); one also in a physical branch sees both.
--
-- The online plan is an Add-on of that branch: an Add-on already runs
-- outside the Plan queue on its own window, so it never pushes a physical
-- plan back or waits behind one. It is seeded inactive at a placeholder
-- price; an Admin sets the price and validity in /admin/plans/products and
-- turns it on. Turning it on fires plan_products_manual_card_placeholder,
-- which seeds the branch's "כרטיסייה ידנית" like every selling branch.
--
-- Run it before the code deploys. Safe before the code: nothing reads
-- is_online yet, and the branch has no members. The code needs it: the
-- branch form writes is_online, and the nightly course sweep and the course
-- clear after a Void or Cancellation read it and stop without it (the
-- dashboard's track reader only logs and hides nothing).
-- ===========================================

SET LOCAL lock_timeout = '3s';

ALTER TABLE public.branches
  ADD COLUMN IF NOT EXISTS is_online BOOLEAN NOT NULL DEFAULT false;

COMMENT ON COLUMN public.branches.is_online IS
  'An online branch: its trainees train remotely on workouts staff build. See src/lib/branches/track.ts.';

DO $$
DECLARE
  v_branch UUID;
BEGIN
  INSERT INTO public.branches (name_he, is_active, is_online, order_index)
  VALUES ('אונליין', true, true, (SELECT COALESCE(MAX(order_index), -1) + 1 FROM public.branches))
  ON CONFLICT (name_he) DO UPDATE SET is_online = true
  RETURNING id INTO v_branch;

  INSERT INTO public.plan_products
    (branch_id, slug, name_he, blurb_he, kind, price_ils, sessions_total, duration_days,
     once_per_trainee, max_installments, order_index, is_active)
  VALUES
    (v_branch, 'online_monthly', 'ליווי אונליין חודשי', NULL, 'addon', 1, NULL, 30,
     false, 1, 0, false)
  ON CONFLICT (slug) DO NOTHING;
END $$;
