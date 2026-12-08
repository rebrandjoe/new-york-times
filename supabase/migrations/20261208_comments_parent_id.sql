-- Threaded replies + staff flag on comments
alter table public.comments
  add column if not exists parent_id uuid references public.comments(id) on delete cascade;

alter table public.comments
  add column if not exists is_staff boolean not null default false;

create index if not exists comments_parent_id_idx on public.comments(parent_id);
