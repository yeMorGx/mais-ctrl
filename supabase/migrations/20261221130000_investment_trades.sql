-- Lançamentos da carteira pessoal: cada compra e venda com data. Quantidade, preço médio e valor aplicado
-- do ativo (public.investments) passam a ser calculados a partir deles.
create table if not exists public.investment_trades (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  investment_id uuid not null references public.investments(id) on delete cascade,
  side text not null check (side in ('buy', 'sell')),
  traded_on date not null check (traded_on >= date '1990-01-01'),
  quantity numeric(20,8) not null check (quantity > 0),
  price numeric(20,8) not null check (price >= 0),
  fees numeric(14,2) not null default 0 check (fees >= 0),
  estimated boolean not null default false,   -- data que o app supôs, à espera da pessoa conferir
  created_at timestamptz not null default now()
);
create index if not exists investment_trades_asset_idx on public.investment_trades (investment_id, traded_on);
create index if not exists investment_trades_user_idx on public.investment_trades (user_id);
grant select, insert, update, delete on public.investment_trades to authenticated;
grant all on public.investment_trades to service_role;
alter table public.investment_trades enable row level security;
drop policy if exists "investment_trades_own" on public.investment_trades;
create policy "investment_trades_own" on public.investment_trades for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (
    select 1 from public.investments i where i.id = investment_id and i.user_id = auth.uid()));

-- Meta de quanto cada tipo deve pesar na carteira.
create table if not exists public.investment_targets (
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (char_length(type) <= 30),
  pct numeric(5,2) not null check (pct > 0 and pct <= 100),
  primary key (user_id, type)
);
grant select, insert, update, delete on public.investment_targets to authenticated;
grant all on public.investment_targets to service_role;
alter table public.investment_targets enable row level security;
drop policy if exists "investment_targets_own" on public.investment_targets;
create policy "investment_targets_own" on public.investment_targets for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- O que já está na carteira vira uma primeira compra, com a data do cadastro (a pessoa confere depois).
insert into public.investment_trades (user_id, investment_id, side, traded_on, quantity, price, estimated)
select i.user_id, i.id, 'buy', coalesce(i.start_date, (i.created_at at time zone 'America/Sao_Paulo')::date), i.quantity, i.avg_price, i.start_date is null
from public.investments i
where i.type in ('acao', 'fii', 'etf', 'bdr', 'cripto') and i.quantity > 0 and i.avg_price is not null
  and not exists (select 1 from public.investment_trades t where t.investment_id = i.id);

-- Refaz quantidade e preço médio do ativo. Custo médio: compra soma com as taxas; venda tira pelo preço médio.
create or replace function public.recalc_investment(p_investment uuid) returns void
language plpgsql security invoker set search_path = public as $$
declare t record; q numeric := 0; cost numeric := 0;
begin
  for t in select side, quantity, price, fees from public.investment_trades where investment_id = p_investment
           order by traded_on, case side when 'buy' then 0 else 1 end, created_at, id loop
    if t.side = 'buy' then
      q := q + t.quantity; cost := cost + t.quantity * t.price + t.fees;
    else
      if t.quantity > q then raise exception 'A venda é maior do que a quantidade que você tinha na data.' using errcode = 'P0001'; end if;
      cost := cost - cost * (t.quantity / q); q := q - t.quantity;
    end if;
  end loop;
  update public.investments set quantity = q, avg_price = case when q > 0 then round(cost / q, 4) else 0 end,
    invested_amount = round(cost, 2), current_amount = case when q > 0 then current_amount else 0 end
  where id = p_investment;
end $$;

create or replace function public.investment_trades_recalc() returns trigger
language plpgsql security invoker set search_path = public as $$
begin
  if tg_op = 'DELETE' then perform public.recalc_investment(old.investment_id); return old; end if;
  perform public.recalc_investment(new.investment_id);
  if tg_op = 'UPDATE' and old.investment_id <> new.investment_id then perform public.recalc_investment(old.investment_id); end if;
  return new;
end $$;
drop trigger if exists investment_trades_recalc on public.investment_trades;
create trigger investment_trades_recalc after insert or update or delete on public.investment_trades
  for each row execute function public.investment_trades_recalc();
