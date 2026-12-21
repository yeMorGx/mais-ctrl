-- Gastos fixos: contas que se repetem todo mês (aluguel, luz, internet, escola...).
create table if not exists public.fixed_expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  category text not null default 'Outros' check (char_length(category) <= 40),
  amount numeric(14,2) not null check (amount > 0),
  due_day smallint not null check (due_day between 1 and 31),
  varies boolean not null default false,               -- o valor muda todo mês (luz, água)
  card_id uuid references public.user_cards(id) on delete set null,
  start_month date not null check (extract(day from start_month) = 1),
  end_month date check (extract(day from end_month) = 1),  -- último mês em que vale; vazio = continua
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists fixed_expenses_user_idx on public.fixed_expenses (user_id);
create index if not exists fixed_expenses_card_idx on public.fixed_expenses (card_id);

-- O que é próprio de um mês: valor diferente do normal e se já foi pago.
create table if not exists public.fixed_expense_months (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  expense_id uuid not null references public.fixed_expenses(id) on delete cascade,
  month date not null check (extract(day from month) = 1),
  amount numeric(14,2) check (amount > 0),
  paid_at timestamptz,
  unique (expense_id, month)
);
create index if not exists fixed_expense_months_user_idx on public.fixed_expense_months (user_id, month);

grant select, insert, update, delete on public.fixed_expenses, public.fixed_expense_months to authenticated;
grant all on public.fixed_expenses, public.fixed_expense_months to service_role;
alter table public.fixed_expenses enable row level security;
alter table public.fixed_expense_months enable row level security;
drop policy if exists "fixed_expenses_own" on public.fixed_expenses;
create policy "fixed_expenses_own" on public.fixed_expenses for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "fixed_expense_months_own" on public.fixed_expense_months;
create policy "fixed_expense_months_own" on public.fixed_expense_months for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (
    select 1 from public.fixed_expenses f where f.id = expense_id and f.user_id = auth.uid()));
