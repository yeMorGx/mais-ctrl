-- +Invest fase 2: favoritos, preço-alvo com alerta e agendamento do alerta.

create table if not exists public.asset_watchlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  symbol text not null check (symbol ~ '^\^?[A-Z0-9.]{3,12}$'),
  created_at timestamptz not null default now(),
  unique (user_id, symbol)
);
grant select, insert, update, delete on public.asset_watchlist to authenticated;
grant all on public.asset_watchlist to service_role;
alter table public.asset_watchlist enable row level security;
drop policy if exists "watchlist_own" on public.asset_watchlist;
create policy "watchlist_own" on public.asset_watchlist for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Preço-alvo: avisa uma vez quando a cotação cruza o alvo; editar o alvo arma o aviso de novo (triggered_at = null).
create table if not exists public.price_targets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  symbol text not null check (symbol ~ '^\^?[A-Z0-9.]{3,12}$'),
  target_price numeric(14,4) not null check (target_price > 0),
  direction text not null check (direction in ('above', 'below')),
  alert_enabled boolean not null default true,
  triggered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, symbol)
);
grant select, insert, update, delete on public.price_targets to authenticated;
grant all on public.price_targets to service_role;
alter table public.price_targets enable row level security;
drop policy if exists "targets_own" on public.price_targets;
create policy "targets_own" on public.price_targets for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop trigger if exists price_targets_updated on public.price_targets;
create trigger price_targets_updated before update on public.price_targets
  for each row execute function public.investments_touch_updated_at();

-- Alerta de preço-alvo: a cada 15 min, dias úteis, 10h–18h de Brasília (13h–21h UTC).
select cron.unschedule('price-alerts')
where exists (select 1 from cron.job where jobname = 'price-alerts');
select cron.schedule(
  'price-alerts',
  '*/15 13-21 * * 1-5',
  $$
  select net.http_post(
    url := 'https://odiyieecbvospaqmbyjf.supabase.co/functions/v1/price-alerts',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select value from private.app_secrets where key = 'cron_secret')
    ),
    body := '{}'::jsonb
  );
  $$
);
