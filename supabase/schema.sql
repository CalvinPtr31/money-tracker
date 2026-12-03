create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type text not null check (type in ('income', 'expense')),
  amount bigint not null check (amount > 0),
  category text not null check (category in ('Makan', 'Transport', 'Belanja', 'Tagihan', 'Gaji', 'Lainnya')),
  date date not null default current_date,
  note text not null default '',
  created_at timestamptz not null default now()
);

alter table public.transactions enable row level security;

grant select, insert, delete on public.transactions to authenticated;

create policy "select own" on public.transactions
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "insert own" on public.transactions
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "delete own" on public.transactions
  for delete to authenticated using ((select auth.uid()) = user_id);
