-- Preço do combustível (ANP): terça e sábado de manhã. São dois arquivos, um pedido para cada.
select cron.unschedule(jobname) from cron.job where jobname in ('fuel-prices-leves', 'fuel-prices-pesados');

select cron.schedule('fuel-prices-leves', '10 9 * * 2,6', $$
  select net.http_post(
    url := 'https://odiyieecbvospaqmbyjf.supabase.co/functions/v1/fuel-prices?part=leves',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select value from private.app_secrets where key = 'cron_secret')),
    body := '{}'::jsonb, timeout_milliseconds := 120000);
$$);
select cron.schedule('fuel-prices-pesados', '20 9 * * 2,6', $$
  select net.http_post(
    url := 'https://odiyieecbvospaqmbyjf.supabase.co/functions/v1/fuel-prices?part=pesados',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select value from private.app_secrets where key = 'cron_secret')),
    body := '{}'::jsonb, timeout_milliseconds := 120000);
$$);
