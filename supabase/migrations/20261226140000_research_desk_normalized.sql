-- Research Desk normalized schema.
-- STATUS: NOT APPLIED. Review before running.
-- Target project only: mmwa-research-desk-dev (gvnzclkohtdsmvnxlndk).
-- Do not run against supabase-camel-lantern (uhkmgirkogzmnkkidcgm).
--
-- Baseline this file was written against:
--   public.research_sessions only
--   columns: id, created_at, updated_at, version, owner_email, title, topic,
--            seed_url, status, sources, evidence, report, draft, steps,
--            medical_risk, owner_id
--   owner_id nullable, foreign key to auth.users(id)
--   status in (open, investigating, report_ready, archived)
--   RLS enabled, not forced, four ownership policies
--   zero rows, no public triggers or functions
--   no research_sources or research_evidence tables
--   Supabase migration history empty
--
-- This migration refuses to run if public.articles exists, if
-- research_sessions is missing, or if research_sessions is not empty.

do $$
begin
  if exists (
    select 1
    from information_schema.tables
    where table_schema = 'public'
      and table_name = 'articles'
  ) then
    raise exception
      'Refusing to run: public.articles exists. This is not mmwa-research-desk-dev.';
  end if;

  if not exists (
    select 1
    from information_schema.tables
    where table_schema = 'public'
      and table_name = 'research_sessions'
  ) then
    raise exception
      'Baseline table public.research_sessions is missing. Re-inspect before migrating.';
  end if;

  if (select count(*) from public.research_sessions) <> 0 then
    raise exception
      'public.research_sessions is not empty. Do not drop its columns without a new review.';
  end if;
end $$;

alter table public.research_sessions
  drop column if exists sources,
  drop column if exists evidence,
  drop column if exists report,
  drop column if exists draft,
  drop column if exists steps;

alter table public.research_sessions
  alter column owner_id set not null,
  alter column owner_email set not null;

create or replace function public.research_touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.research_enforce_owner()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  session_owner uuid;
  jwt_email text;
begin
  jwt_email := coalesce(auth.jwt() ->> 'email', '');

  if tg_table_name = 'research_sessions' then
    if auth.role() = 'service_role' then
      if new.owner_id is null then
        raise exception 'research_sessions.owner_id is required';
      end if;
      return new;
    end if;
    if new.owner_id is distinct from auth.uid() then
      raise exception 'research session owner must be the signed-in user';
    end if;
    if new.owner_email is distinct from jwt_email or jwt_email = '' then
      raise exception 'research session email must match the signed-in user';
    end if;
    return new;
  end if;

  if tg_table_name = 'editorial_style_profiles' then
    if auth.role() <> 'service_role' and new.owner_id is distinct from auth.uid() then
      raise exception 'row owner must be the signed-in user';
    end if;
    return new;
  end if;

  if tg_table_name in ('editorial_tasks', 'editorial_memory', 'seo_observations') then
    if new.session_id is not null then
      select s.owner_id
        into session_owner
      from public.research_sessions as s
      where s.id = new.session_id;
      if session_owner is null or session_owner is distinct from new.owner_id then
        raise exception 'row owner must match the research session owner';
      end if;
    end if;
    if auth.role() <> 'service_role' and new.owner_id is distinct from auth.uid() then
      raise exception 'row owner must be the signed-in user';
    end if;
    return new;
  end if;

  select s.owner_id
    into session_owner
  from public.research_sessions as s
  where s.id = new.session_id;

  if session_owner is null or session_owner is distinct from new.owner_id then
    raise exception 'row owner must match the research session owner';
  end if;

  if auth.role() <> 'service_role' and new.owner_id is distinct from auth.uid() then
    raise exception 'row owner must be the signed-in user';
  end if;

  return new;
end;
$$;

create or replace function public.claim_assessment_requires_passage()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  assessment uuid;
  assessment_status text;
  passage_count integer;
begin
  if tg_table_name = 'claim_assessment_passages' then
    assessment := coalesce(new.assessment_id, old.assessment_id);
  else
    assessment := new.id;
  end if;

  select status
    into assessment_status
  from public.claim_assessments
  where id = assessment;

  if assessment_status is null then
    return null;
  end if;

  if assessment_status in (
    'supported',
    'partially_supported',
    'contradicted',
    'outdated'
  ) then
    select count(*)
      into passage_count
    from public.claim_assessment_passages
    where assessment_id = assessment;

    if passage_count < 1 then
      raise exception
        'status % requires a retrieved source passage', assessment_status;
    end if;
  end if;

  return null;
end;
$$;

drop trigger if exists research_sessions_touch on public.research_sessions;
create trigger research_sessions_touch
before update on public.research_sessions
for each row
execute function public.research_touch_updated_at();

drop trigger if exists research_sessions_owner on public.research_sessions;
create trigger research_sessions_owner
before insert or update on public.research_sessions
for each row
execute function public.research_enforce_owner();

create table if not exists public.research_sources (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.research_sessions(id) on delete cascade,
  owner_id uuid not null references auth.users(id),
  kind text not null check (kind in (
    'mmwa_article', 'official', 'peer_reviewed', 'news', 'document', 'other'
  )),
  source_tier text not null check (source_tier in ('primary', 'secondary')),
  title text not null,
  url text,
  institution text,
  author text,
  published_at timestamptz,
  retrieved_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.research_passages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.research_sessions(id) on delete cascade,
  source_id uuid not null references public.research_sources(id) on delete cascade,
  owner_id uuid not null references auth.users(id),
  body text not null,
  locator text,
  created_at timestamptz not null default now()
);

create table if not exists public.research_claims (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.research_sessions(id) on delete cascade,
  owner_id uuid not null references auth.users(id),
  statement text not null,
  position integer not null check (position >= 0),
  created_at timestamptz not null default now(),
  unique (session_id, position)
);

create table if not exists public.claim_assessments (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.research_sessions(id) on delete cascade,
  claim_id uuid not null references public.research_claims(id) on delete cascade,
  owner_id uuid not null references auth.users(id),
  status text not null check (status in (
    'supported',
    'partially_supported',
    'contradicted',
    'unverified',
    'outdated',
    'requires_human_confirmation'
  )),
  rationale text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.claim_assessment_passages (
  assessment_id uuid not null references public.claim_assessments(id) on delete cascade,
  passage_id uuid not null references public.research_passages(id) on delete restrict,
  primary key (assessment_id, passage_id)
);

create table if not exists public.research_reports (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.research_sessions(id) on delete cascade,
  owner_id uuid not null references auth.users(id),
  summary text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.research_report_items (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.research_reports(id) on delete cascade,
  kind text not null check (kind in ('finding', 'question')),
  body text not null,
  position integer not null check (position >= 0),
  unique (report_id, kind, position)
);

create table if not exists public.research_drafts (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.research_sessions(id) on delete cascade,
  owner_id uuid not null references auth.users(id),
  body_markdown text not null,
  seo_title text,
  seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.research_draft_headlines (
  id uuid primary key default gen_random_uuid(),
  draft_id uuid not null references public.research_drafts(id) on delete cascade,
  text text not null,
  rationale text not null,
  position integer not null check (position >= 0),
  unique (draft_id, position)
);

create table if not exists public.editorial_tasks (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references public.research_sessions(id) on delete cascade,
  owner_id uuid not null references auth.users(id),
  kind text not null check (kind in (
    'follow_up', 'interview', 'confirmation', 'update', 'other'
  )),
  description text not null,
  status text not null default 'open' check (status in ('open', 'done')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.editorial_style_profiles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id),
  audience text not null,
  principles text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.editorial_memory (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references public.research_sessions(id) on delete set null,
  owner_id uuid not null references auth.users(id),
  topic text not null,
  note text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.seo_observations (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references public.research_sessions(id) on delete set null,
  owner_id uuid not null references auth.users(id),
  provider text not null,
  subject text not null,
  retrieved_at timestamptz not null default now(),
  measured jsonb,
  recommendation text,
  created_at timestamptz not null default now(),
  constraint seo_observations_measured_object
    check (measured is null or jsonb_typeof(measured) = 'object')
);

create index if not exists research_sessions_owner_updated_idx
  on public.research_sessions (owner_id, updated_at desc);
create index if not exists research_sources_session_idx
  on public.research_sources (session_id);
create index if not exists research_passages_source_idx
  on public.research_passages (source_id);
create index if not exists research_claims_session_idx
  on public.research_claims (session_id);
create index if not exists claim_assessments_claim_idx
  on public.claim_assessments (claim_id);
create index if not exists research_reports_session_idx
  on public.research_reports (session_id);
create index if not exists research_drafts_session_idx
  on public.research_drafts (session_id);
create index if not exists editorial_tasks_owner_status_idx
  on public.editorial_tasks (owner_id, status);
create index if not exists editorial_memory_owner_topic_idx
  on public.editorial_memory (owner_id, topic);
create index if not exists seo_observations_owner_idx
  on public.seo_observations (owner_id, retrieved_at desc);

do $$
declare
  child text;
begin
  foreach child in array array[
    'research_sources',
    'research_passages',
    'research_claims',
    'claim_assessments',
    'research_reports',
    'research_drafts'
  ]
  loop
    execute format('drop trigger if exists %I on public.%I', child || '_owner', child);
    execute format(
      'create trigger %I before insert or update on public.%I for each row execute function public.research_enforce_owner()',
      child || '_owner',
      child
    );
  end loop;
end $$;

drop trigger if exists editorial_tasks_owner on public.editorial_tasks;
create trigger editorial_tasks_owner
before insert or update on public.editorial_tasks
for each row
execute function public.research_enforce_owner();

drop trigger if exists editorial_memory_owner on public.editorial_memory;
create trigger editorial_memory_owner
before insert or update on public.editorial_memory
for each row
execute function public.research_enforce_owner();

drop trigger if exists seo_observations_owner on public.seo_observations;
create trigger seo_observations_owner
before insert or update on public.seo_observations
for each row
execute function public.research_enforce_owner();

drop trigger if exists editorial_style_profiles_owner on public.editorial_style_profiles;
create trigger editorial_style_profiles_owner
before insert or update on public.editorial_style_profiles
for each row
execute function public.research_enforce_owner();

drop trigger if exists research_drafts_touch on public.research_drafts;
create trigger research_drafts_touch
before update on public.research_drafts
for each row
execute function public.research_touch_updated_at();

drop trigger if exists editorial_tasks_touch on public.editorial_tasks;
create trigger editorial_tasks_touch
before update on public.editorial_tasks
for each row
execute function public.research_touch_updated_at();

drop trigger if exists editorial_style_profiles_touch on public.editorial_style_profiles;
create trigger editorial_style_profiles_touch
before update on public.editorial_style_profiles
for each row
execute function public.research_touch_updated_at();

drop trigger if exists claim_assessments_need_passage on public.claim_assessments;
create constraint trigger claim_assessments_need_passage
after insert or update on public.claim_assessments
deferrable initially deferred
for each row
execute function public.claim_assessment_requires_passage();

drop trigger if exists claim_assessment_passages_need_passage on public.claim_assessment_passages;
create constraint trigger claim_assessment_passages_need_passage
after insert or delete on public.claim_assessment_passages
deferrable initially deferred
for each row
execute function public.claim_assessment_requires_passage();

do $$
declare
  policy_row record;
begin
  for policy_row in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'research_sessions'
  loop
    execute format(
      'drop policy %I on public.research_sessions',
      policy_row.policyname
    );
  end loop;
end $$;

alter table public.research_sessions enable row level security;

do $$
declare
  owned text;
begin
  foreach owned in array array[
    'research_sessions',
    'research_sources',
    'research_passages',
    'research_claims',
    'claim_assessments',
    'research_reports',
    'research_drafts',
    'editorial_tasks',
    'editorial_memory',
    'seo_observations',
    'editorial_style_profiles'
  ]
  loop
    execute format('alter table public.%I enable row level security', owned);
    execute format('drop policy if exists %I on public.%I', owned || '_select_own', owned);
    execute format('drop policy if exists %I on public.%I', owned || '_insert_own', owned);
    execute format('drop policy if exists %I on public.%I', owned || '_update_own', owned);
    execute format('drop policy if exists %I on public.%I', owned || '_delete_own', owned);
    execute format(
      'create policy %I on public.%I for select to authenticated using (owner_id = auth.uid())',
      owned || '_select_own',
      owned
    );
    execute format(
      'create policy %I on public.%I for insert to authenticated with check (owner_id = auth.uid())',
      owned || '_insert_own',
      owned
    );
    execute format(
      'create policy %I on public.%I for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid())',
      owned || '_update_own',
      owned
    );
    execute format(
      'create policy %I on public.%I for delete to authenticated using (owner_id = auth.uid())',
      owned || '_delete_own',
      owned
    );
    execute format('revoke all on table public.%I from public, anon', owned);
    execute format(
      'grant select, insert, update, delete on table public.%I to authenticated',
      owned
    );
  end loop;
end $$;

alter table public.claim_assessment_passages enable row level security;
alter table public.research_report_items enable row level security;
alter table public.research_draft_headlines enable row level security;

drop policy if exists claim_assessment_passages_select_own on public.claim_assessment_passages;
create policy claim_assessment_passages_select_own
on public.claim_assessment_passages
for select to authenticated
using (
  exists (
    select 1 from public.claim_assessments as a
    where a.id = assessment_id and a.owner_id = auth.uid()
  )
);
drop policy if exists claim_assessment_passages_insert_own on public.claim_assessment_passages;
create policy claim_assessment_passages_insert_own
on public.claim_assessment_passages
for insert to authenticated
with check (
  exists (
    select 1 from public.claim_assessments as a
    where a.id = assessment_id and a.owner_id = auth.uid()
  )
  and exists (
    select 1 from public.research_passages as p
    where p.id = passage_id and p.owner_id = auth.uid()
  )
);
drop policy if exists claim_assessment_passages_delete_own on public.claim_assessment_passages;
create policy claim_assessment_passages_delete_own
on public.claim_assessment_passages
for delete to authenticated
using (
  exists (
    select 1 from public.claim_assessments as a
    where a.id = assessment_id and a.owner_id = auth.uid()
  )
);

drop policy if exists research_report_items_select_own on public.research_report_items;
create policy research_report_items_select_own
on public.research_report_items
for select to authenticated
using (
  exists (
    select 1 from public.research_reports as r
    where r.id = report_id and r.owner_id = auth.uid()
  )
);
drop policy if exists research_report_items_insert_own on public.research_report_items;
create policy research_report_items_insert_own
on public.research_report_items
for insert to authenticated
with check (
  exists (
    select 1 from public.research_reports as r
    where r.id = report_id and r.owner_id = auth.uid()
  )
);
drop policy if exists research_report_items_delete_own on public.research_report_items;
create policy research_report_items_delete_own
on public.research_report_items
for delete to authenticated
using (
  exists (
    select 1 from public.research_reports as r
    where r.id = report_id and r.owner_id = auth.uid()
  )
);

drop policy if exists research_draft_headlines_select_own on public.research_draft_headlines;
create policy research_draft_headlines_select_own
on public.research_draft_headlines
for select to authenticated
using (
  exists (
    select 1 from public.research_drafts as d
    where d.id = draft_id and d.owner_id = auth.uid()
  )
);
drop policy if exists research_draft_headlines_insert_own on public.research_draft_headlines;
create policy research_draft_headlines_insert_own
on public.research_draft_headlines
for insert to authenticated
with check (
  exists (
    select 1 from public.research_drafts as d
    where d.id = draft_id and d.owner_id = auth.uid()
  )
);
drop policy if exists research_draft_headlines_delete_own on public.research_draft_headlines;
create policy research_draft_headlines_delete_own
on public.research_draft_headlines
for delete to authenticated
using (
  exists (
    select 1 from public.research_drafts as d
    where d.id = draft_id and d.owner_id = auth.uid()
  )
);

revoke all on table public.claim_assessment_passages from public, anon;
revoke all on table public.research_report_items from public, anon;
revoke all on table public.research_draft_headlines from public, anon;
grant select, insert, delete on table public.claim_assessment_passages to authenticated;
grant select, insert, delete on table public.research_report_items to authenticated;
grant select, insert, delete on table public.research_draft_headlines to authenticated;

revoke all on function public.research_touch_updated_at() from public;
revoke all on function public.research_enforce_owner() from public;
revoke all on function public.claim_assessment_requires_passage() from public;
