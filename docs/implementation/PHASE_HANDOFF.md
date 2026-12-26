# Phase handoff — Prompt 1 → Prompt 2

## What was inspected

- Repository `rebrandjoe/new-york-times`.
- `main` head `daebec77657f7fd79cd9da3cbae761fcce5c433d`.
- Branches including `ask-mmwa-phase-1` (`3705f11`) and `feat/mmwa-health-intelligence` (`852d87d`).
- Open PRs (dependabot and link-management #15). None merged here.
- Admin auth: `requireAdmin` + `ADMIN_EMAIL`.
- Supabase helpers under `src/lib/supabase/`.
- SEO helpers under `src/lib/seo/` plus sitemap/robots/news-sitemap routes.
- Migrations on `main` are website-only (disclaimer, comments, views, newsletter, cancel). No research migration on `main`.

## Branch comparison

| Branch | Research code | Safe to merge into foundation? |
|--------|----------------|--------------------------------|
| `main` | None | Yes — this is the base |
| `ask-mmwa-phase-1` | Full Phase-1 modules, JSON store, stub SQL `SELECT 1` | No |
| `feat/mmwa-health-intelligence` | Partial port: `types.ts`, `store.ts`, `SessionControls.tsx`, DEV schema SQL `20261226_research_desk_schema.sql`. Missing actions/extract/investigate/routes that the controls import | No — would not build |

## What was implemented

- Branch `feat/mmwa-editorial-intelligence` from verified `main`.
- Fix: `CountryField` in `ArticleEditor` now receives `className={fieldClass()}`.
- These handoff documents.

## Files

- Modified: `src/components/admin/ArticleEditor.tsx`
- Created: `docs/implementation/*.md` (five files)

## Database

- None applied.
- No production or DEV migration in this phase.

## Tests

- `tsc --noEmit`: fail then pass (see PHASE_STATE).
- `npm run build`: pass with placeholder `NEXT_PUBLIC_SUPABASE_*` (build does not need live DB for static generation of this app's current pages).

## Outstanding

1. Authenticated Vercel inspection (project `new-york-times`, env targets, last good/failed deployment). Not available in this sandbox.
2. Authenticated inspection of both Supabase projects, including why DEV has `research_sessions` with empty migration history, and the reported website migration failure. Not queried. Do not repair production migration history in Phase 2 unless a change is proven safe.
3. Research application code is intentionally **not** on this branch yet.

## Decisions

See `ARCHITECTURE_DECISIONS.md` AD-001 through AD-008.

## Git

- Branch: `feat/mmwa-editorial-intelligence`
- Parent: `daebec77657f7fd79cd9da3cbae761fcce5c433d`
- Feature commit SHA: filled after push (see commit on the branch).

## Entry condition for Master Prompt 2

Read this file and `PHASE_STATE.md` first.

Then, with credentials that are **not** the production website database:

1. Inspect `mmwa-research-desk-dev` schema, RLS, indexes, and migration history.
2. Represent that state in a new versioned migration. Do not `db reset` the remote.
3. Do not apply anything to `supabase-camel-lantern`.
4. Keep working on `feat/mmwa-editorial-intelligence`.
