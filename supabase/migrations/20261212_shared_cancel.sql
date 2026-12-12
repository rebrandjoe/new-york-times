-- Shared cancellation feedback for newsletter + premium (additive).

alter table public.newsletter_subscribers
  add column if not exists unsubscribe_reason text;

alter table public.subscriptions
  add column if not exists cancel_token uuid;

alter table public.subscriptions
  add column if not exists cancel_reason text;

update public.subscriptions
set cancel_token = coalesce(cancel_token, gen_random_uuid())
where cancel_token is null;

create unique index if not exists subscriptions_cancel_token_idx
  on public.subscriptions (cancel_token)
  where cancel_token is not null;
