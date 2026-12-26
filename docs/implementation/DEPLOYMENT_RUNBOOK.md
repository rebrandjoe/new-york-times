# Deployment runbook

## Now

Do not deploy `feat/mmwa-editorial-intelligence` to production.

Do not change production environment variables.

Do not apply research SQL to `supabase-camel-lantern`.

## Known production shape (from repo, not from a live Vercel API call this session)

- Framework: Next.js
- Build: `npm run build` → `next build && serwist build serwist.config.mjs`
- Cron routes in `vercel.json` only
- Public site: https://josephmmwa.com
- Env **names** (values never recorded here): see `.env.example`

## Vercel access gap

This sandbox's Vercel CLI is not authenticated. A later phase must run, from an authenticated session:

```bash
vercel project ls
vercel inspect <deployment-url>
vercel env ls
```

Record project id, production branch, Node version, and which Supabase URL **name** is Production vs Preview. Never print secret values.

## Preview (Phase 5)

- Preview must use `mmwa-research-desk-dev` (or a dedicated Preview env), not the website production database.
- Protected Preview. No public `/research`.

## Rollback

- Production stays on last green `main` deployment (`daebec7` at time of this audit, unless `main` moves).
- This feature branch can be abandoned without touching `main`.
