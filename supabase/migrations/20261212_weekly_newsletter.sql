-- Weekly newsletter editions + settings (additive only).
-- Run in Supabase SQL editor if not applied via CLI.

create table if not exists public.newsletter_settings (
  id int primary key default 1 check (id = 1),
  auto_send_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

insert into public.newsletter_settings (id, auto_send_enabled)
values (1, true)
on conflict (id) do nothing;

create table if not exists public.newsletter_editions (
  id uuid primary key default gen_random_uuid(),
  week_key text not null,
  week_start timestamptz not null,
  week_end timestamptz not null,
  status text not null default 'draft'
    check (status in ('draft', 'sending', 'sent', 'skipped', 'failed')),
  article_ids uuid[] not null default '{}',
  subject text,
  recipient_count int not null default 0,
  success_count int not null default 0,
  failure_count int not null default 0,
  error_message text,
  triggered_by text not null default 'cron',
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  unique (week_key)
);

create index if not exists newsletter_editions_status_idx
  on public.newsletter_editions (status, week_key);

alter table public.newsletter_settings enable row level security;
alter table public.newsletter_editions enable row level security;

comment on table public.newsletter_editions is
  'One row per weekly MMWA Briefing edition; week_key prevents duplicate sends.';
