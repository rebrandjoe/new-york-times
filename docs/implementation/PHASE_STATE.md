# Phase state

## Current phase

**1 — Audit and clean foundation.** Complete for code baseline. Infrastructure inspection of live Supabase and Vercel is partial (see outstanding).

## Branch

- Name: `feat/mmwa-editorial-intelligence`
- Base: `main` @ `daebec77657f7fd79cd9da3cbae761fcce5c433d`
- Not merged to `main`

## Inspected

- GitHub branches listed 2026-12-26.
- `main` shallow clone typecheck and production build.
- `ArticleEditor.tsx` and `CountryField.tsx`.
- `updateArticle` signature.
- `src/lib/supabase/*`, `vercel.json`, `.env.example` (names only).
- Research trees on `ask-mmwa-phase-1` and `feat/mmwa-health-intelligence` (prior session + this audit).
- Open PRs: #15, #12, #11, #6, #5, #2. None are the editorial-intelligence branch.

## Not completed in this environment

- Live Vercel project inspection: CLI has no token (`vercel project ls` → no credentials). Connector search did not return Vercel tools.
- Live Supabase SQL for `supabase-camel-lantern` and `mmwa-research-desk-dev`: no CLI login and no database URL in this sandbox. Do not guess schemas.
- `ops/research-desk-db/...baseline.sql` is **not** on `main` or `ask-mmwa-phase-1` (HTTP 404 previously).

## Tests this phase

| Check | Result |
|-------|--------|
| `npx tsc --noEmit` before fix | FAIL: `ArticleEditor.tsx(578,12) TS2741` missing `className` on `CountryField` |
| `npx tsc --noEmit` after fix | PASS (exit 0) |
| `npm run build` with placeholder public Supabase env | PASS (Next.js + Serwist wrote `public/sw.js`) |

## Next phase entry

Phase 2 may start when:

1. This branch is the working branch.
2. Operator can reach `mmwa-research-desk-dev` with the Supabase CLI **without** pointing at production.
3. A schema dump or `supabase db` inspection of the DEV project is recorded before any migration is applied.
4. `supabase db reset` is forbidden against the remote DEV project.
