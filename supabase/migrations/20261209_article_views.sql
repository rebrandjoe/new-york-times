-- Article readership events for Most Read (7-day unique-ish ranking).
-- Run in Supabase SQL editor if migrations are not applied automatically.

create table if not exists public.article_views (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.articles (id) on delete cascade,
  visitor_hash text not null,
  created_at timestamptz not null default now()
);

-- One counted view per visitor per article per UTC calendar day (limits refresh spam).
create unique index if not exists article_views_unique_daily
  on public.article_views (article_id, visitor_hash, ((created_at at time zone 'utc')::date));

create index if not exists article_views_created_at_idx
  on public.article_views (created_at desc);

create index if not exists article_views_article_created_idx
  on public.article_views (article_id, created_at desc);

alter table public.article_views enable row level security;

-- No direct client access — inserts and ranking go through the Next.js API / server (service role).
drop policy if exists "article_views_no_direct_access" on public.article_views;
-- Intentionally no policies for anon/authenticated: deny by default when RLS is on.

comment on table public.article_views is
  'Privacy-conscious article view events. visitor_hash is a non-reversible client token hash; no raw IP stored.';
