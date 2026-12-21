-- Aviso semanal do "1 ano de Premium grátis": segunda-feira às 09:00 de Brasília (12:00 UTC).
select cron.unschedule('weekly-free-year')
where exists (select 1 from cron.job where jobname = 'weekly-free-year');

select cron.schedule(
  'weekly-free-year',
  '0 12 * * 1',
  $$
  select net.http_post(
    url := 'https://odiyieecbvospaqmbyjf.supabase.co/functions/v1/weekly-free-year',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select value from private.app_secrets where key = 'cron_secret')
    ),
    body := '{}'::jsonb
  );
  $$
);
