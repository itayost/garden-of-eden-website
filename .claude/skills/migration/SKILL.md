---
name: migration
description: Create a Supabase database migration as a file in a pull request, with RLS validation
disable-model-invocation: true
---

# Create Database Migration

A migration reaches production only through a pull request: after the merge, the Migrate
workflow (`.github/workflows/migrate.yml`) runs `supabase db push` once Itay approves it in
the `supabase-production` GitHub environment, and Vercel promotes the build only after that.
Never apply it directly (no Supabase MCP `apply_migration`, no write through `execute_sql`,
no SQL for Itay to paste in the SQL editor).

## Steps

1. **Ask** the user what the migration should do (if not already specified).
2. **Read** the current schema first: `supabase/schema.sql` when present, else read-only
   Supabase MCP queries (project `sedqdnpdvwpivrocdlmh`).
3. **Name**: `supabase/migrations/YYYYMMDDHHMMSS_description.sql`, the timestamp taken now
   (UTC) and newer than every file on `main`; description in snake_case.
   `scripts/ci/check-migrations.sh origin/main` checks this, and CI runs it.
4. **Write the SQL** so it is safe to run while the previous build still serves traffic
   (Vercel holds the new build until the migration is in): add first, drop in a later release.
   Each file runs in one transaction, so no `create index concurrently`.
5. **RLS**: a new table always gets `ALTER TABLE <name> ENABLE ROW LEVEL SECURITY;` and either
   a policy (ask who should have access) or, for server-only tables, no policy and no grants.
6. **Types**: update `src/types/database.generated.ts` in the same PR from the Supabase MCP
   `generate_typescript_types` output after the migration is live, or by matching the new
   columns until then; say which in the PR.
7. **Open the PR** and tell the user that merging it will ask for their approval in GitHub
   (Actions, the Migrate run, "Review deployments").
8. **After the merge**, check with the read-only `list_migrations` and `get_advisors`
   (security) tools that it applied cleanly.

## Important

- Do NOT hardcode generated IDs in data migrations. Data fixes are migrations too.
- For `DECIMAL` columns on assessments, follow existing conventions: `DECIMAL(5,3)` for sprints, `DECIMAL(5,1)` for jumps, `DECIMAL(5,2)` for kaiser.
- If SQL was ever run by hand in an emergency, add the matching migration file in a PR
  right away, or the history table and the files drift apart and `db push` refuses to run.
