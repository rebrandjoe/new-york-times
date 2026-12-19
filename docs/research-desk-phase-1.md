# MMWA Research Desk — Phase 1

Private editorial research workspace for The Mmwa Health Network.

## Scope

- Route tree: `/research`, `/research/[id]`
- Modules: `src/lib/research/*`
- Access: same admin gate as `/admin` (`requireAdmin` + `ADMIN_EMAIL`)
- **No publish action.** Drafts stay private.
- **Does not modify** production article tables, payments, or Buffer.

## Local data store

Sessions are stored as JSON under `data/research/` (gitignored).

Optional env:

- `RESEARCH_DATA_DIR` — absolute path override for the session directory

On serverless hosts without persistent disk, use a durable volume or later swap the store for a **dev** Supabase project (migration sketch in `supabase/migrations/20261219_research_desk_phase1.sql` — **do not apply to production** without explicit approval).

## Workflow

1. Sign in as admin → open `/research`
2. Create a session (topic and/or URL)
3. **Run investigation** — archive search + seed URL fetch
4. Optionally add more URLs or upload a PDF
5. **Generate private draft** — headlines + markdown notes
6. Edit/save draft in the desk
7. File the story in the existing CMS only when you choose

## Safety

- SSRF protections on outbound fetches (`ssrf.ts`)
- PDF size capped at 8MB; weak text extraction for scanned PDFs
- No agent credentials for CMS publish APIs
