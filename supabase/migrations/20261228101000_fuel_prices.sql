-- Preço do combustível por cidade, da pesquisa semanal da ANP. Só a função fuel-prices grava.
create table if not exists public.fuel_prices (
  state text not null,
  city_key text not null,                 -- nome sem acento, em maiúsculas; vazio = média do estado
  city text not null,
  fuel text not null check (fuel in ('gasolina', 'etanol', 'diesel', 'gnv')),
  avg_price numeric(6,3) not null check (avg_price > 0),
  stations integer not null,
  first_day date not null,
  last_day date not null,
  prices numeric[] not null default '{}', -- preço de cada posto pesquisado, do menor para o maior
  cheapest jsonb not null default '[]',   -- os 10 mais baratos: nome, endereço, bandeira, preço e dia da coleta
  updated_at timestamptz not null default now(),
  primary key (state, city_key, fuel)
);
revoke all on public.fuel_prices from anon, authenticated;
grant select on public.fuel_prices to authenticated;
grant all on public.fuel_prices to service_role;
alter table public.fuel_prices enable row level security;
drop policy if exists "fuel_prices_read" on public.fuel_prices;
create policy "fuel_prices_read" on public.fuel_prices for select to authenticated using (true);
