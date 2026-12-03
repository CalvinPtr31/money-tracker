-- Each "Atur saldo" adds a row; the newest one is the current balance anchor.
create table public.balance_anchors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  amount bigint not null check (amount >= 0),
  date date not null,
  created_at timestamptz not null default now()
);

alter table public.balance_anchors enable row level security;

grant select, insert on public.balance_anchors to authenticated;

create policy "select own" on public.balance_anchors
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "insert own" on public.balance_anchors
  for insert to authenticated with check ((select auth.uid()) = user_id);
