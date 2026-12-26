-- Corridas e entregas: ganhos de motorista de app, entregador e motoboy.
create table if not exists public.driver_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  works text[] not null default '{}' check (cardinality(works) <= 4),
  sources text[] not null default '{}' check (cardinality(sources) <= 20),
  vehicle text not null check (vehicle in ('carro', 'moto', 'bicicleta')),
  fuel text check (fuel in ('gasolina', 'etanol', 'diesel', 'gnv')),          -- vazio: bicicleta
  km_per_liter numeric(5,1) check (km_per_liter > 0 and km_per_liter <= 200),
  state text check (state ~ '^[A-Z]{2}$'),
  city_key text check (char_length(city_key) <= 80),                          -- vazio: usa a média do estado
  same_income boolean not null default false,                                 -- a renda já cadastrada é este mesmo dinheiro
  costs_on_card boolean not null default false,                               -- combustível e gastos já estão na fatura
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Um dia de trabalho. Preço e consumo ficam gravados: mudar o cadastro não altera o que já passou.
create table if not exists public.driver_days (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  work_date date not null,
  km numeric(7,1) check (km > 0 and km <= 3000),
  minutes integer check (minutes > 0 and minutes <= 1440),
  fuel text check (fuel in ('gasolina', 'etanol', 'diesel', 'gnv')),
  fuel_price numeric(6,3) check (fuel_price > 0 and fuel_price < 100),
  fuel_typed boolean not null default false,                                  -- a pessoa digitou o preço
  km_per_liter numeric(5,1) check (km_per_liter > 0 and km_per_liter <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, work_date)
);

create table if not exists public.driver_earnings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  day_id uuid not null references public.driver_days(id) on delete cascade,
  source text not null check (char_length(source) between 1 and 30),
  label text check (char_length(label) <= 60),                                -- nome da loja ou da transportadora
  kind text not null default 'total' check (kind in ('total', 'unit', 'daily')),
  amount numeric(12,2) not null check (amount > 0),
  base numeric(12,2) check (base >= 0),
  units integer check (units >= 0 and units <= 5000),
  unit_price numeric(10,2) check (unit_price >= 0),
  received_on date,                                                           -- vazio: ainda não caiu
  entry text not null default 'typed' check (entry in ('typed', 'print')),
  created_at timestamptz not null default now()
);
create index if not exists driver_earnings_day_idx on public.driver_earnings (day_id);
create index if not exists driver_earnings_user_idx on public.driver_earnings (user_id);

create table if not exists public.driver_costs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  spent_on date not null,
  category text not null default 'Outros' check (char_length(category) <= 40),
  amount numeric(12,2) not null check (amount > 0),
  note text check (char_length(note) <= 120),
  created_at timestamptz not null default now()
);
create index if not exists driver_costs_user_idx on public.driver_costs (user_id, spent_on);

revoke all on public.driver_profiles, public.driver_days, public.driver_earnings, public.driver_costs from anon;
grant select, insert, update, delete on public.driver_profiles, public.driver_days, public.driver_earnings, public.driver_costs to authenticated;
grant all on public.driver_profiles, public.driver_days, public.driver_earnings, public.driver_costs to service_role;
alter table public.driver_profiles enable row level security;
alter table public.driver_days enable row level security;
alter table public.driver_earnings enable row level security;
alter table public.driver_costs enable row level security;

drop policy if exists "driver_profiles_own" on public.driver_profiles;
create policy "driver_profiles_own" on public.driver_profiles for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "driver_days_own" on public.driver_days;
create policy "driver_days_own" on public.driver_days for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "driver_costs_own" on public.driver_costs;
create policy "driver_costs_own" on public.driver_costs for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "driver_earnings_own" on public.driver_earnings;
create policy "driver_earnings_own" on public.driver_earnings for all to authenticated using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (select 1 from public.driver_days d where d.id = day_id and d.user_id = auth.uid()));

-- Salva o dia e os ganhos dele de uma vez: ou entra tudo, ou nada. Roda com os direitos de quem chama.
create or replace function public.save_driver_day(_day jsonb, _earnings jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_id uuid;
begin
  if jsonb_typeof(_earnings) is distinct from 'array' or jsonb_array_length(_earnings) not between 1 and 20 then
    raise exception 'O dia precisa de 1 a 20 ganhos';
  end if;
  insert into public.driver_days as d (user_id, work_date, km, minutes, fuel, fuel_price, fuel_typed, km_per_liter)
  values (auth.uid(), (_day->>'work_date')::date, (_day->>'km')::numeric, (_day->>'minutes')::integer, _day->>'fuel',
          (_day->>'fuel_price')::numeric, coalesce((_day->>'fuel_typed')::boolean, false), (_day->>'km_per_liter')::numeric)
  on conflict (user_id, work_date) do update set
    km = excluded.km, minutes = excluded.minutes, fuel = excluded.fuel, fuel_price = excluded.fuel_price,
    fuel_typed = excluded.fuel_typed, km_per_liter = excluded.km_per_liter, updated_at = now()
  returning d.id into v_id;
  delete from public.driver_earnings where day_id = v_id;
  insert into public.driver_earnings (user_id, day_id, source, label, kind, amount, base, units, unit_price, received_on)
  select auth.uid(), v_id, e->>'source', nullif(btrim(e->>'label'), ''), e->>'kind', (e->>'amount')::numeric, (e->>'base')::numeric,
         (e->>'units')::integer, (e->>'unit_price')::numeric, (e->>'received_on')::date
  from jsonb_array_elements(_earnings) e;
  return v_id;
end $$;
revoke all on function public.save_driver_day(jsonb, jsonb) from public, anon;
grant execute on function public.save_driver_day(jsonb, jsonb) to authenticated;
