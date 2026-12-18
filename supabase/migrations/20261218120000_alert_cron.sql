-- Agendador dos alertas de vencimento: roda todo dia às 08:00 de Brasília (11:00 UTC).
create extension if not exists pg_cron;
create extension if not exists pg_net;

create schema if not exists private;
create table if not exists private.app_secrets (key text primary key, value text not null);
alter table private.app_secrets enable row level security; -- sem policies: só o service role lê
revoke all on schema private from anon, authenticated;
revoke all on private.app_secrets from anon, authenticated;

insert into private.app_secrets (key, value)
values ('cron_secret', encode(gen_random_bytes(32), 'hex'))
on conflict (key) do nothing;

create or replace function public.get_cron_secret() returns text
language sql security definer set search_path = private, public as
$f$ select value from private.app_secrets where key = 'cron_secret' $f$;
revoke all on function public.get_cron_secret() from public, anon, authenticated;
grant execute on function public.get_cron_secret() to service_role;

select cron.unschedule('check-expiring-subscriptions')
where exists (select 1 from cron.job where jobname = 'check-expiring-subscriptions');

select cron.schedule(
  'check-expiring-subscriptions',
  '0 11 * * *',
  $$
  select net.http_post(
    url := 'https://odiyieecbvospaqmbyjf.supabase.co/functions/v1/check-expiring-subscriptions',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select value from private.app_secrets where key = 'cron_secret')
    ),
    body := '{}'::jsonb
  );
  $$
);
