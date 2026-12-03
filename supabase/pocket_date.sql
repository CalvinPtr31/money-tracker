-- Lets a user change a pocket's start date. Run after pockets.sql.
grant update (date) on public.pockets to authenticated;
