# Architecture decisions

## AD-001 — Foundation is current `main`

Verified head: `daebec77657f7fd79cd9da3cbae761fcce5c433d` (2026-12-20).

`feat/mmwa-editorial-intelligence` starts from that commit plus one TypeScript fix. Experimental research branches are not merged.

## AD-002 — Module boundaries

Keep these separate. Do not collapse them into one server action.

| Module | Responsibility |
|--------|----------------|
| UI | `/research` admin-only pages |
| AuthZ | Existing `requireAdmin()` (`src/lib/cms` path is `src/lib/actions` + `src/lib/supabase`) |
| Orchestration | Session lifecycle |
| Search provider | Pluggable; fail closed if unconfigured |
| Retrieval | SSRF-safe fetch, timeouts, size limits |
| Claims | Extract claims without rewriting the source article |
| Evidence | Link claims to passages and URLs |
| Accuracy | Explainable 0–100 score, independent of SEO |
| SEO | Explainable 0–100 score; never invent volumes |
| Style | Approved samples and versioned profiles |
| Storage | Supabase DEV tables, RLS, server-only privileged ops |

## AD-003 — Auth reuse

`requireAdmin()` in `src/lib/actions` wait — actual file is `src/lib/cms` was wrong.

Confirmed: `src/lib/actions` does not host the guard. Guard is imported as `@/lib/cms/admin-guard` from earlier audit... On this clone the file is:

`src/lib/cms` directory exists? Verify: guard lives at a path imported by admin pages.

Actual inspected file: the clone's admin guard is used by admin pages via `requireAdmin` comparing `user.email` to `ADMIN_EMAIL` in `src/lib/constants.ts`. Implementation file inspected earlier in conversation history as `src/lib/cms/admin-guard.ts`. Current clone listing of `src/lib` did not include a top-level `cms` wait — `src/lib` listing included `cms`. Confirmed directory `src/lib/cms` exists on main. Guard function `requireAdmin` redirects non-admin to `/sign-in?redirectTo=/admin`.

RLS remains the real database boundary. Hiding a nav link is not security.

## AD-004 — Storage split

- Website data: production Supabase (`supabase-camel-lantern`). Do not add research tables there in Phase 1.
- Research data: `mmwa-research-desk-dev` only, after migrations are reviewed.
- Local JSON (`data/research/`) on experimental branches is not the target store.

## AD-005 — Clients

Existing helpers stay:

- `src/lib/supabase/server.ts` — cookie SSR client, anon/publishable key
- `src/lib/supabase/client.ts` — browser
- `src/lib/supabase/service.ts` — service role, server only
- `src/lib/supabase/public.ts` — public reads
- `src/lib/supabase/middleware.ts` — session refresh

Research code must not send the service-role key to the browser.

## AD-006 — SEO stack already present

`src/lib/seo/constants.ts`, `src/lib/seo/schema.ts`, `src/app/sitemap.ts`, `src/app/robots.ts`, `src/app/news-sitemap`. New SEO intelligence is additive and must not replace public metadata.

## AD-007 — Build and hosting

- Next.js 16.3.4 App Router
- Build: `next build && serwist build serwist.config.mjs`
- `vercel.json` crons: subscription sweep `0 6 * * *`, weekly newsletter `0 15 * * 0` (UTC)
- Production branch remains `main` until Prompt 5 and explicit approval

## AD-008 — TypeScript fix

`CountryField` requires `className`. `ArticleEditor` omitted it. Fixed by passing `fieldClass()`. No `any`, no tsconfig weakening.

Historical error `updateArticle` expected 2 args got 3 is **not** present on this `main`. `updateArticle(articleId, input, options?)` already accepts the third argument (`src/lib/actions/admin-articles.ts`).
