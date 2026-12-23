-- A trainer reaches the records (assessments, goals, nutrition, summaries and
-- forms) only of trainees in their branches, in the database too.
--
-- The older policies of these tables check the role alone, so a trainer of
-- one branch could read, and in part change, the other branch's trainees with
-- a direct query. These are RESTRICTIVE: they narrow what a trainer already
-- has and grant nothing by themselves. Admins, and trainees with their own
-- rows, are not limited by them.
--
-- The app's pages and actions already run the same check. Deploy the code of
-- this pull request first: the rankings read every trainee's assessments, and
-- read them with the service role from there on. Safe to rerun.

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'player_assessments',
    'player_goals',
    'player_rating_snapshots',
    'nutrition_measurements',
    'nutrition_recommendations',
    'trainee_meal_plans',
    'trainee_summaries',
    'nutrition_forms',
    'pre_workout_forms',
    'post_workout_forms',
    'mental_questionnaires'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Trainers reach only trainees of their branches" ON public.%I', t);
    EXECUTE format(
      'CREATE POLICY "Trainers reach only trainees of their branches" ON public.%I
         AS RESTRICTIVE FOR ALL TO authenticated
         USING (
           (SELECT get_user_role((SELECT auth.uid()))) IS DISTINCT FROM ''trainer''
           OR user_id = (SELECT auth.uid())
           OR shares_branch_with(user_id)
         )
         WITH CHECK (
           (SELECT get_user_role((SELECT auth.uid()))) IS DISTINCT FROM ''trainer''
           OR user_id = (SELECT auth.uid())
           OR shares_branch_with(user_id)
         )', t);
  END LOOP;
END $$;
