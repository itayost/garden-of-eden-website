-- A trainer reaches the communication log (היסטוריית תקשורת) only of trainees
-- in their branches, in the database too.
--
-- The policies of 20260618094422 check the role alone, so a trainer of one
-- branch could read, add or change notes on the other branch's trainees with
-- a direct query. This one is RESTRICTIVE: it narrows those policies and
-- grants nothing by itself. Admins are not limited, and an author who left
-- the branch can no longer change what they wrote about its trainees.
--
-- The app's server actions already run the same check (PR 259), so nothing
-- changes on screen. Safe to rerun.

DROP POLICY IF EXISTS "Staff reach the communication log of their branches" ON public.trainee_communication_log;
CREATE POLICY "Staff reach the communication log of their branches" ON public.trainee_communication_log
  AS RESTRICTIVE FOR ALL TO authenticated
  USING (
    (SELECT get_user_role((SELECT auth.uid()))) = 'admin'
    OR shares_branch_with(trainee_id)
  )
  WITH CHECK (
    (SELECT get_user_role((SELECT auth.uid()))) = 'admin'
    OR shares_branch_with(trainee_id)
  );

-- Records this migration in the history, so a later `supabase db push` skips it.
INSERT INTO supabase_migrations.schema_migrations (version, name)
VALUES ('20261222130000', 'communication_log_branch_scope')
ON CONFLICT (version) DO NOTHING;
