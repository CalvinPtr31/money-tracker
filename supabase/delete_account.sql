-- Deleting data or the whole account. Run once, after categories.sql and targets.sql.

-- True only if this session typed the password within the last 5 minutes. The app signs
-- in again right before deleting, so a session left open elsewhere cannot delete anything.
create function public.password_is_fresh() returns boolean
language sql stable set search_path = ''
as $$
  select exists (
    select 1 from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) as a
    where a ->> 'method' = 'password' and (a ->> 'timestamp')::bigint > extract(epoch from now()) - 300
  )
$$;

-- security definer: users have no direct delete right on most tables.
-- Every statement is limited to auth.uid().
create function public.delete_my_data() returns void
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null or not public.password_is_fresh() then
    raise exception 'Masukkan password lagi untuk menghapus.';
  end if;
  delete from public.pocket_moves where user_id = me;
  delete from public.transactions where user_id = me;
  delete from public.pockets where user_id = me;
  delete from public.balance_anchors where user_id = me;
  delete from public.categories where user_id = me;
end
$$;

create function public.delete_my_account() returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform public.delete_my_data();
  delete from auth.users where id = auth.uid();
end
$$;

revoke execute on function public.delete_my_data(), public.delete_my_account() from public, anon;
grant execute on function public.delete_my_data(), public.delete_my_account() to authenticated;

-- Lets the app remove the profile photo before the account goes.
create policy "avatar delete own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
