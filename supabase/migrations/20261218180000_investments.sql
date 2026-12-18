-- Investimentos: carteira pessoal, campos de cotação/rendimento no +2 e cache de cotações.

-- Carteira pessoal (painel). Mesmo formato do +2 para usar a mesma tela.
create table if not exists public.investments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  type text not null,               -- acao, fii, etf, bdr, cripto, cdb, lci_lca, tesouro, poupanca, caixinha, fundos, previdencia, reserva, outro
  institution text,
  ticker text,                      -- PETR4, HGLG11, IVVB11, bitcoin (id da CoinGecko)
  quantity numeric(20,8),
  avg_price numeric(14,4),          -- preço médio pago por unidade
  invested_amount numeric(14,2) not null default 0,
  current_amount numeric(14,2) not null default 0,  -- valor digitado (usado quando não há cotação nem taxa)
  rate_mode text,                   -- cdi (% do CDI), selic (% da Selic), pre (% a.a.), ipca (IPCA + % a.a.)
  rate_value numeric(8,4),
  start_date date,
  maturity_date date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint investments_rate_mode check (rate_mode is null or rate_mode in ('cdi','selic','pre','ipca')),
  constraint investments_quantity_pos check (quantity is null or quantity >= 0)
);
create index if not exists investments_user_idx on public.investments(user_id);
grant select, insert, update, delete on public.investments to authenticated;
grant all on public.investments to service_role;
alter table public.investments enable row level security;
drop policy if exists "investments_own" on public.investments;
create policy "investments_own" on public.investments for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace function public.investments_touch_updated_at() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists investments_updated on public.investments;
create trigger investments_updated before update on public.investments
  for each row execute function public.investments_touch_updated_at();

-- +2: mesmos campos de cotação e rendimento.
alter table public.couple_investments add column if not exists ticker text;
alter table public.couple_investments add column if not exists quantity numeric(20,8);
alter table public.couple_investments add column if not exists avg_price numeric(14,4);
alter table public.couple_investments add column if not exists rate_mode text;
alter table public.couple_investments add column if not exists rate_value numeric(8,4);
alter table public.couple_investments add column if not exists start_date date;
alter table public.couple_investments add column if not exists maturity_date date;
alter table public.couple_investments drop constraint if exists couple_investments_rate_mode;
alter table public.couple_investments add constraint couple_investments_rate_mode
  check (rate_mode is null or rate_mode in ('cdi','selic','pre','ipca'));

-- Cache de cotações e índices, escrito só pela função market-quotes (service role).
create table if not exists public.market_quotes (
  key text primary key,             -- stock:PETR4, crypto:bitcoin, index:cdi
  price numeric(20,8),
  change_pct numeric(10,4),
  name text,
  logo_url text,
  payload jsonb,
  updated_at timestamptz not null default now()
);
grant all on public.market_quotes to service_role;
alter table public.market_quotes enable row level security;
