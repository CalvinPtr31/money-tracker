-- Savings targets: a pocket with a price. Run once, after pockets.sql.
alter table public.pockets
  add column target bigint check (target > 0),
  add column deadline date,
  add column completed_at timestamptz;

grant update (completed_at) on public.pockets to authenticated;
