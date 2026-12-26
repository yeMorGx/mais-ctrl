-- Corridas: cor do veículo no desenho, e a posição de cada posto para o mapa.
alter table public.driver_profiles add column if not exists color text check (char_length(color) <= 20);  -- código de PAINTS em src/lib/vehicles.ts

-- Postos da pesquisa de preço, com a posição do cadastro público da ANP. Só a função fuel-prices grava.
create table if not exists public.fuel_stations (
  id text primary key,                    -- CNPJ, só números
  state text not null,
  city_key text not null,                 -- mesmo formato de fuel_prices
  lat double precision,
  lng double precision,
  checked_at timestamptz,                 -- vazio = ainda não procurado; preenchido sem lat = a ANP não tem a posição
  check ((lat is null) = (lng is null))
);
create index if not exists fuel_stations_city on public.fuel_stations (state, city_key);
create index if not exists fuel_stations_todo on public.fuel_stations (state) where checked_at is null;
revoke all on public.fuel_stations from anon, authenticated;
grant select on public.fuel_stations to authenticated;
grant all on public.fuel_stations to service_role;
alter table public.fuel_stations enable row level security;
drop policy if exists "fuel_stations_read" on public.fuel_stations;
create policy "fuel_stations_read" on public.fuel_stations for select to authenticated using (true);
