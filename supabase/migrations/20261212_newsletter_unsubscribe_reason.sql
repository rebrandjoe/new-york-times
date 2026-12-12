-- Optional feedback reason on unsubscribe (additive).

alter table public.newsletter_subscribers
  add column if not exists unsubscribe_reason text;

comment on column public.newsletter_subscribers.unsubscribe_reason is
  'Optional reason chosen on the public unsubscribe form.';
