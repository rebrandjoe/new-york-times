-- Reliable newsletter unsubscribe.
-- Safe / additive. Run in Supabase SQL editor.

-- Dedicated token that is never cleared on confirm (confirm_token may be reused only for confirm).
alter table public.newsletter_subscribers
  add column if not exists unsubscribe_token uuid;

alter table public.newsletter_subscribers
  add column if not exists unsubscribed_at timestamptz;

alter table public.newsletter_subscribers
  add column if not exists confirmed_at timestamptz;

-- Backfill unsubscribe tokens for existing rows
update public.newsletter_subscribers
set unsubscribe_token = coalesce(unsubscribe_token, gen_random_uuid())
where unsubscribe_token is null;

create unique index if not exists newsletter_subscribers_unsub_token_idx
  on public.newsletter_subscribers (unsubscribe_token)
  where unsubscribe_token is not null;

-- RPC used by the public unsubscribe page (security definer, no broad table grants).
create or replace function public.unsubscribe_newsletter(p_token text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  if p_token is null or length(trim(p_token)) < 10 then
    return false;
  end if;

  -- Prefer dedicated unsubscribe_token; also accept confirm_token for older emails.
  select id into v_id
  from public.newsletter_subscribers
  where unsubscribe_token::text = trim(p_token)
     or confirm_token::text = trim(p_token)
  limit 1;

  if v_id is null then
    return false;
  end if;

  update public.newsletter_subscribers
  set
    unsubscribed_at = coalesce(unsubscribed_at, now()),
    status = case
      when exists (
        select 1 from information_schema.columns
        where table_schema = 'public'
          and table_name = 'newsletter_subscribers'
          and column_name = 'status'
      ) then 'unsubscribed'
      else status
    end
  where id = v_id
    and unsubscribed_at is null;

  -- Already unsubscribed still counts as success for the user.
  return true;
end;
$$;

revoke all on function public.unsubscribe_newsletter(text) from public;
grant execute on function public.unsubscribe_newsletter(text) to anon, authenticated;

comment on function public.unsubscribe_newsletter(text) is
  'Marks a newsletter subscriber as unsubscribed by unsubscribe_token or confirm_token.';
