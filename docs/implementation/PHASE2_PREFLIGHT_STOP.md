# Phase 2 preflight — STOP

Date: 2026-12-26
Branch: `feat/mmwa-editorial-intelligence`
No migration was written, tested, or applied.
No remote database was reset, altered, or queried with SQL.

## Checks

| Check | Result |
|-------|--------|
| Active git branch is `feat/mmwa-editorial-intelligence` | PASS. Local and origin HEAD `1a907db1ded535886ce2af5ae32ddc15c265aa7a`. |
| Phase 1 commit preserved | PASS. `fefc26d044d68b07b4cac1b2e43a47621c6be8b6` is an ancestor of HEAD. Parent of that commit is `main` `daebec77657f7fd79cd9da3cbae761fcce5c433d`. |
| Live project is `gvnzclkohtdsmvnxlndk` (`mmwa-research-desk-dev`) | NOT CONFIRMED. Unauthenticated `GET https://gvnzclkohtdsmvnxlndk.supabase.co/auth/v1/health` returned HTTP 401, so that ref’s host is live. No API key, database URL, or Supabase connector was available, so the project **name**, schema, and migration history were not read. |
| Reject `uhkmgirkogzmnkkidcgm` (`supabase-camel-lantern`) | ENFORCED for this session. No SQL, migration, reset, or env change was sent to that ref. Its host also returned HTTP 401 to an unauthenticated health GET. That is not a schema inspection. |
| Inspect DEV schema, constraints, defaults, indexes, RLS, grants, rows | NOT DONE. Blocked. |
| Record live `research_sessions` as baseline | NOT DONE. Blocked. |
| Explain empty migration history from the database | NOT VERIFIED. See hypothesis below. |
| Compare committed Research Desk SQL | DONE from Git only. See comparison. |
| Forward-only migration designed and applied | NOT DONE. Applying one without the live baseline could collide with or rewrite the existing table. |
| Isolated local database test | NOT DONE. This environment has no Supabase CLI, Docker, or `psql`. |
| Vercel Preview `NEXT_PUBLIC_SUPABASE_URL` points at the DEV ref | NOT VERIFIED. `vercel` CLI has no token. No Vercel connector tools were returned. Env values were not printed. |

## Explicit rejection

Any operation whose target ref is `uhkmgirkogzmnkkidcgm` is rejected. That includes migrations, `db push`, `db reset`, SQL editor scripts, storage changes, and changing production Vercel env vars to that project as part of this work.

## Why a table can exist with an empty migration history (unverified)

This is a mechanism, not a finding from `supabase_migrations.schema_migrations`.

Supabase records CLI/Dashboard migration-runner history in `supabase_migrations.schema_migrations`. A table created by pasting SQL into the SQL editor, or by an older manual script, does not insert that history row. The repo also never merged a `CREATE TABLE research_sessions` onto `main`, so production migration files cannot explain a DEV table.

Until `schema_migrations` and `pg_catalog` are read on `gvnzclkohtdsmvnxlndk`, do not treat this as the actual cause.

## Committed Research Desk SQL vs this branch

Neither file is on `feat/mmwa-editorial-intelligence` or `main`.

| File | Branch | What it does |
|------|--------|----------------|
| `supabase/migrations/20261219_research_desk_phase1.sql` | `ask-mmwa-phase-1` (`3705f11`) | Comment plus `SELECT 1;`. Creates nothing. |
| `supabase/migrations/20261226_research_desk_schema.sql` | `feat/mmwa-health-intelligence` (`852d87d`) | `CREATE TABLE IF NOT EXISTS` for `research_sessions`, `research_sources`, `research_evidence`, indexes, and owner RLS. Not a normalized claim/evidence model. Not applied from this branch. |

`main` migrations are website-only: disclaimer, comments, article views, newsletter, shared cancel. They do not mention `research_sessions`.

The 20261226 file must not be replayed blindly. `CREATE TABLE IF NOT EXISTS` would leave an older, different `research_sessions` in place and then fail, or partially apply, when later statements assume the new columns.

## Required before any DEV migration

1. Authenticated read-only session whose URL ref is exactly `gvnzclkohtdsmvnxlndk`. Abort if it is `uhkmgirkogzmnkkidcgm`.
2. Dump columns, constraints, defaults, indexes, policies, grants, and `count(*)` for `research_sessions` and every other `research_*` relation. Record that dump in git before a migration file is added.
3. `SELECT version, name FROM supabase_migrations.schema_migrations ORDER BY version;`
4. Confirm Vercel Preview `NEXT_PUBLIC_SUPABASE_URL` host is `gvnzclkohtdsmvnxlndk.supabase.co` without printing the key. Abort on any other ref.
5. Replay the new forward-only migration on an empty local Postgres first, then on a copy of the dumped DEV schema. Only then `db push` to DEV. Never `db reset` the remote.
