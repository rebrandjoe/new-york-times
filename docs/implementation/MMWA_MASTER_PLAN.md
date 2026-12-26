# MMWA Internal Editorial Intelligence — Master Plan

Private newsroom system inside the existing Next.js site. Not a public AI publisher.

## Capabilities (later phases)

1. Research and discovery
2. Article verification (claim-by-claim)
3. SEO and search opportunity intelligence
4. Editorial recommendations and human verification tasks
5. Writing-style adaptation from approved samples

## Constraints

- Branch only. Never commit experimental work directly to `main`.
- Existing CMS, auth, subscriptions, newsletter, SEO, and published articles stay intact.
- Research persistence uses `mmwa-research-desk-dev` only.
- Existing website Supabase project (`supabase-camel-lantern`) is not a target for research migrations.
- No automatic article publish.
- No fabricated search volumes, citations, or evidence.
- AI verification is not proof of truth.

## Phase order

| Phase | Prompt | Outcome |
|-------|--------|---------|
| 1 | Audit and foundation | This document set. Branch `feat/mmwa-editorial-intelligence` from verified `main`. Baseline build green. |
| 2 | Database | Reconcile `mmwa-research-desk-dev`, versioned migrations, RLS, replace JSON persistence. |
| 3 | Research engine | Claim extraction, evidence, accuracy score, human tasks. |
| 4 | SEO and style | Separate SEO score, honest provider data, style profile. |
| 5 | Preview and release | Full tests, Vercel Preview against DEV Supabase, production only after explicit approval. |

## Foundation decision (Phase 1)

Do **not** merge `ask-mmwa-phase-1` or `feat/mmwa-health-intelligence` into this branch.

Those branches are preserved as references. Their research code is incomplete relative to current `main` and still uses local JSON storage. Phase 2 designs the real schema against the DEV project before application code is ported.
