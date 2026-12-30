-- Avisos do celular espalhados pelo dia: às 8h as rotinas calculam tudo e deixam aqui, cada aviso com a sua hora.
create table public.push_queue (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  key text not null check (char_length(key) <= 200),
  note jsonb not null check (pg_column_size(note) <= 8000),
  send_at timestamptz not null,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, key)
);
create index push_queue_waiting on public.push_queue (send_at) where sent_at is null;
create index push_queue_last on public.push_queue (user_id, sent_at) where sent_at is not null;
alter table public.push_queue enable row level security;
revoke all on public.push_queue from anon, authenticated;
grant all on public.push_queue to service_role;

-- O que já pode sair: um por pessoa de cada vez, com pelo menos 30 minutos entre dois. Das 21h às 22h sai o que sobrou, sem esperar.
-- O de ontem não sai mais, porque diria "hoje" no dia errado.
create function private.push_queue_ready() returns setof bigint language sql stable security definer set search_path = public as $$
  select distinct on (q.user_id) q.id from push_queue q
  where q.sent_at is null and q.send_at <= now()
    and (q.send_at at time zone 'America/Sao_Paulo')::date = (now() at time zone 'America/Sao_Paulo')::date
    and extract(hour from now() at time zone 'America/Sao_Paulo') between 8 and 21
    and (extract(hour from now() at time zone 'America/Sao_Paulo') = 21
      or not exists (select 1 from push_queue p where p.user_id = q.user_id and p.sent_at > now() - interval '30 minutes'))
  order by q.user_id, q.send_at, q.id
$$;
revoke all on function private.push_queue_ready() from public, anon, authenticated;

create function public.claim_push_queue() returns setof public.push_queue language sql security definer set search_path = public as $$
  update public.push_queue set sent_at = now() where sent_at is null and id in (select private.push_queue_ready()) returning *
$$;
revoke all on function public.claim_push_queue() from public, anon, authenticated;
grant execute on function public.claim_push_queue() to service_role;

-- A mesma rotina de cada minuto, agora olhando também esta fila.
select cron.schedule('app-alerts', '* * * * *', $$
  select private.run_app_alerts('') where exists (select 1 from public.push_campaigns where sent_at is null and send_at <= now())
    or exists (select 1 from public.user_news where sent_at is null and (kind = 'ac_login' or extract(hour from now() at time zone 'America/Sao_Paulo') between 7 and 21))
    or exists (select 1 from private.push_queue_ready());
$$);
notify pgrst, 'reload schema';
