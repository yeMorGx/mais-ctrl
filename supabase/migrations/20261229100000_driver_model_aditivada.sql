-- Corridas: modelo da moto ou do carro, e gasolina aditivada (V-Power, Grid, Ipimax) com preço próprio.
alter table public.driver_profiles add column if not exists model text check (char_length(model) <= 60);  -- código da lista do app ou o nome digitado

alter table public.driver_profiles drop constraint if exists driver_profiles_fuel_check;
alter table public.driver_profiles add constraint driver_profiles_fuel_check check (fuel in ('gasolina', 'aditivada', 'etanol', 'diesel', 'gnv'));
alter table public.driver_days drop constraint if exists driver_days_fuel_check;
alter table public.driver_days add constraint driver_days_fuel_check check (fuel in ('gasolina', 'aditivada', 'etanol', 'diesel', 'gnv'));
alter table public.fuel_prices drop constraint if exists fuel_prices_fuel_check;
alter table public.fuel_prices add constraint fuel_prices_fuel_check check (fuel in ('gasolina', 'aditivada', 'etanol', 'diesel', 'gnv'));
