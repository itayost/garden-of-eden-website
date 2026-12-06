-- When an Assessment last changed, stamped by the database on every insert
-- and update. The goal proposals job reads it to tell a finished Assessment
-- from one staff are still filling, which it used to read from the rating
-- snapshot's computed_at (a snapshot that is going away with the FIFA card).

alter table public.player_assessments add column updated_at timestamptz;

-- Backfill with what the job read until now: the live snapshot's
-- computed_at, else created_at. The table's own triggers (goal achievement
-- checks, benchmark recalculation) must not run for this, so they are off
-- for the backfill only.
alter table public.player_assessments disable trigger user;

update public.player_assessments a
set updated_at = coalesce(
  (
    select max(s.computed_at)
    from public.player_rating_snapshots s
    where s.assessment_id = a.id and s.deleted_at is null
  ),
  a.created_at,
  now()
);

alter table public.player_assessments enable trigger user;

alter table public.player_assessments
  alter column updated_at set default now(),
  alter column updated_at set not null;

create trigger player_assessments_set_updated_at
  before insert or update on public.player_assessments
  for each row execute function public.set_row_updated_at();
