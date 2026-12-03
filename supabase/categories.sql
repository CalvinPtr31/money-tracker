-- Custom categories. Run once, after edit_transaction.sql.
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (
    name = trim(name)
    and char_length(name) between 1 and 30
    and lower(name) not in ('makan', 'transport', 'belanja', 'tagihan', 'gaji', 'lainnya')
  ),
  created_at timestamptz not null default now()
);

create unique index categories_user_name on public.categories (user_id, lower(name));

alter table public.categories enable row level security;

grant select, insert, delete on public.categories to authenticated;
grant update (name) on public.categories to authenticated;

create policy "select own" on public.categories
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "insert own" on public.categories
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "update own" on public.categories
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "delete own" on public.categories
  for delete to authenticated using ((select auth.uid()) = user_id);

-- The fixed list on transactions is replaced by a trigger that also accepts own categories.
alter table public.transactions drop constraint transactions_category_check;

create function public.check_category() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.category in ('Makan', 'Transport', 'Belanja', 'Tagihan', 'Gaji', 'Lainnya')
    or exists (select 1 from public.categories where user_id = new.user_id and name = new.category) then
    return new;
  end if;
  raise exception 'Kategori tidak valid.';
end
$$;

create trigger check_category
  before insert or update of category on public.transactions
  for each row execute function public.check_category();

-- Renaming and deleting also move the old transactions, all or nothing.
create function public.rename_category(p_id uuid, p_name text) returns void
language plpgsql set search_path = ''
as $$
declare
  old_name text;
begin
  select name into old_name from public.categories where id = p_id for update;
  if not found then
    raise exception 'Kategori tidak ditemukan.';
  end if;
  update public.categories set name = trim(p_name) where id = p_id;
  update public.transactions set category = trim(p_name) where category = old_name;
end
$$;

create function public.delete_category(p_id uuid) returns void
language plpgsql set search_path = ''
as $$
declare
  old_name text;
begin
  select name into old_name from public.categories where id = p_id for update;
  if not found then
    raise exception 'Kategori tidak ditemukan.';
  end if;
  update public.transactions set category = 'Lainnya' where category = old_name;
  delete from public.categories where id = p_id;
end
$$;
