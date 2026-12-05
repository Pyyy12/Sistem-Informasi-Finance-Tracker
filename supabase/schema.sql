create table if not exists public.transactions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 title text not null check (char_length(title) between 1 and 120),
 amount bigint not null check (amount > 0 and amount <= 9007199254740991),
 type text not null check (type in ('income','expense')),
 category text not null,
 date date not null,
 created_at timestamptz not null default now()
);
create index if not exists transactions_user_date_idx on public.transactions(user_id,date desc);
alter table public.transactions enable row level security;
revoke all on public.transactions from anon;
grant select, insert, update, delete on public.transactions to authenticated;
drop policy if exists own_transactions on public.transactions;
create policy own_transactions on public.transactions for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
