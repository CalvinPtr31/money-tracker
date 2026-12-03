-- Editing a transaction. Run once, after pockets.sql.
-- created_at is not granted: balances depend on it.
grant update (type, amount, category, date, note, pocket_id) on public.transactions to authenticated;

create policy "update own" on public.transactions
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id and public.owns_pocket(pocket_id));

-- Only cover moves (tied to a transaction) can be deleted.
grant delete on public.pocket_moves to authenticated;

create policy "delete own cover" on public.pocket_moves
  for delete to authenticated using ((select auth.uid()) = user_id and transaction_id is not null);

-- The cover move is replaced only when money changes, so editing a note or category
-- never moves funds between pockets.
create function public.update_transaction(
  p_id uuid, p_type text, p_amount bigint, p_category text, p_date date, p_note text,
  p_pocket uuid, p_cover_from uuid, p_cover_amount bigint
) returns void
language plpgsql set search_path = ''
as $$
declare
  old public.transactions;
begin
  select * into old from public.transactions where id = p_id for update;
  if not found then
    raise exception 'Transaksi tidak ditemukan.';
  end if;

  update public.transactions
  set type = p_type, amount = p_amount, category = p_category, date = p_date, note = p_note, pocket_id = p_pocket
  where id = p_id;

  if (old.type, old.amount, old.date, old.pocket_id) is distinct from (p_type, p_amount, p_date, p_pocket) then
    delete from public.pocket_moves where transaction_id = p_id;
    if p_cover_amount > 0 then
      insert into public.pocket_moves (from_pocket, to_pocket, amount, transaction_id)
      values (p_cover_from, p_pocket, p_cover_amount, p_id);
    end if;
  end if;
end
$$;
