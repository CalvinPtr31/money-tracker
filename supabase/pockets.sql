-- Kantong budget. A null pocket means "Pribadi", the main pocket: total minus the others.
create table public.pockets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 30),
  date date not null,
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.transactions add column pocket_id uuid references public.pockets (id);

-- Money moved between pockets. Does not change the total balance.
create table public.pocket_moves (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  from_pocket uuid references public.pockets (id) on delete cascade,
  to_pocket uuid references public.pockets (id) on delete cascade,
  amount bigint not null check (amount > 0),
  transaction_id uuid references public.transactions (id) on delete cascade,
  created_at timestamptz not null default now(),
  check (from_pocket is distinct from to_pocket)
);

-- Foreign keys skip RLS, so ownership of a referenced pocket is checked here.
create function public.owns_pocket(p uuid) returns boolean
language sql stable set search_path = ''
as $$
  select p is null or exists (select 1 from public.pockets where id = p and user_id = (select auth.uid()))
$$;

alter table public.pockets enable row level security;
alter table public.pocket_moves enable row level security;

grant select, insert on public.pockets to authenticated;
grant update (archived) on public.pockets to authenticated;
grant select, insert on public.pocket_moves to authenticated;

create policy "select own" on public.pockets
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "insert own" on public.pockets
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "update own" on public.pockets
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "select own" on public.pocket_moves
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "insert own" on public.pocket_moves
  for insert to authenticated
  with check ((select auth.uid()) = user_id and public.owns_pocket(from_pocket) and public.owns_pocket(to_pocket));

drop policy "insert own" on public.transactions;
create policy "insert own" on public.transactions
  for insert to authenticated
  with check ((select auth.uid()) = user_id and public.owns_pocket(pocket_id));

-- Functions run as the caller (RLS applies) and are all-or-nothing.
create function public.add_transaction(
  p_type text, p_amount bigint, p_category text, p_date date, p_note text,
  p_pocket uuid, p_cover_from uuid, p_cover_amount bigint
) returns void
language plpgsql set search_path = ''
as $$
declare
  new_id uuid;
begin
  insert into public.transactions (type, amount, category, date, note, pocket_id)
  values (p_type, p_amount, p_category, p_date, p_note, p_pocket)
  returning id into new_id;

  if p_cover_amount > 0 then
    insert into public.pocket_moves (from_pocket, to_pocket, amount, transaction_id)
    values (p_cover_from, p_pocket, p_cover_amount, new_id);
  end if;
end
$$;

create function public.create_pocket(p_name text, p_date date, p_amount bigint) returns void
language plpgsql set search_path = ''
as $$
declare
  new_id uuid;
begin
  insert into public.pockets (name, date) values (trim(p_name), p_date) returning id into new_id;

  if p_amount > 0 then
    insert into public.pocket_moves (to_pocket, amount) values (new_id, p_amount);
  end if;
end
$$;

-- Returns what is left to Pribadi, then fills the pocket with the new amount.
create function public.refill_pocket(p_pocket uuid, p_leftover bigint, p_amount bigint) returns void
language plpgsql set search_path = ''
as $$
begin
  if p_leftover > 0 then
    insert into public.pocket_moves (from_pocket, amount) values (p_pocket, p_leftover);
  elsif p_leftover < 0 then
    insert into public.pocket_moves (to_pocket, amount) values (p_pocket, -p_leftover);
  end if;

  insert into public.pocket_moves (to_pocket, amount) values (p_pocket, p_amount);
end
$$;
