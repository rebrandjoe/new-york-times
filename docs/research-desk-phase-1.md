# MMWA Research Desk — Phase 1 (on feat/mmwa-health-intelligence)

Private editorial research workspace for The Mmwa Health Network.

## Scope

- Routes: `/research`, `/research/[id]`
- Modules: `src/lib/research/*`
- Access: same admin gate as `/admin` (`requireAdmin` + admin email)
- **No publish action.** Drafts stay private.
- **Does not modify** production article tables, payments, or Buffer.

## Persistence

- Phase 1 code still includes a file-backed store (`data/research/`) for local development.
- Schema migration for durable storage: `supabase/migrations/20261226_research_desk_schema.sql`
- Apply that migration only to the **development** Supabase project after Docker validation.
- **Do not apply experimental research migrations to production.**

## Workflow

1. Sign in as admin → `/research`
2. Create a session (topic and/or URL)
3. Open session → Run investigation / Add URL / Generate private draft
4. File the story in the CMS only when you choose

## Safety

- SSRF protections on outbound fetches (`ssrf.ts`)
- PDF size capped at 8MB
- No automatic CMS publish
