-- Medição de uso do site (só com permissão), registro de acesso exigido por lei e dados legais do site.

-- 1) Visitas. Sem conta, sem e-mail e sem endereço IP: só um número sorteado no navegador.
create table public.site_visits (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  visitor uuid not null,
  visit uuid not null,
  event text not null check (event in ('view', 'signup', 'checkout')),
  page text not null check (page ~ '^/[a-z0-9/-]{0,60}$'),
  source text check (source ~ '^[a-z0-9._-]{1,60}$'),
  device text not null check (device in ('celular', 'tablet', 'computador')),
  lang text not null check (lang in ('pt', 'en'))
);
create index site_visits_at on public.site_visits (at);
create index site_visits_visitor on public.site_visits (visitor, at);
alter table public.site_visits enable row level security;
revoke all on public.site_visits from anon, authenticated;

create function public.track_visit(_visitor uuid, _visit uuid, _event text, _page text, _source text, _device text, _lang text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if _visitor is null or _visit is null then return; end if;
  -- Freio contra abuso: por navegador e no total do dia.
  if (select count(*) from public.site_visits v where v.visitor = _visitor and v.at > now() - interval '1 day') >= 500 then return; end if;
  if (select count(*) from public.site_visits v where v.at > now() - interval '1 day') >= 50000 then return; end if;
  insert into public.site_visits (visitor, visit, event, page, source, device, lang)
  values (_visitor, _visit, _event, _page, _source, _device, _lang);
exception when check_violation or not_null_violation then return;
end $$;

-- Quem tira a permissão apaga o que já tinha mandado.
create function public.forget_visitor(_visitor uuid)
returns void language sql security definer set search_path = '' as $$
  delete from public.site_visits where visitor = _visitor;
$$;

create function public.site_report(_days int)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare d int := least(greatest(coalesce(_days, 30), 1), 180); since timestamptz; before timestamptz; r jsonb;
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'not allowed' using errcode = '42501'; end if;
  since := (date_trunc('day', now() at time zone 'America/Sao_Paulo') - make_interval(days => d - 1)) at time zone 'America/Sao_Paulo';
  before := since - make_interval(days => d);
  with v as (select * from public.site_visits where at >= since)
  select jsonb_build_object(
    'visitors', (select count(distinct visitor) from v),
    'visits', (select count(distinct visit) from v),
    'signups', (select count(distinct visitor) from v where event = 'signup'),
    'plans', (select count(distinct visitor) from v where page = '/pricing'),
    'started', (select count(distinct visitor) from v where page = '/comecar'),
    'checkouts', (select count(distinct visitor) from v where event = 'checkout'),
    'before', (select count(distinct visitor) from public.site_visits where at >= before and at < since),
    'days', (select coalesce(jsonb_agg(jsonb_build_object('day', g.day, 'visitors', (select count(distinct visitor) from v where (at at time zone 'America/Sao_Paulo')::date = g.day)) order by g.day), '[]')
      from (select generate_series((since at time zone 'America/Sao_Paulo')::date, (now() at time zone 'America/Sao_Paulo')::date, interval '1 day')::date as day) g),
    'pages', (select coalesce(jsonb_agg(x order by x.n desc, x.name), '[]') from (select page as name, count(distinct visitor) as n from v where event = 'view' group by page order by 2 desc, 1 limit 12) x),
    'sources', (select coalesce(jsonb_agg(x order by x.n desc, x.name), '[]') from (select source as name, count(distinct visitor) as n from v where source is not null group by source order by 2 desc, 1 limit 8) x),
    'devices', (select coalesce(jsonb_agg(x order by x.n desc, x.name), '[]') from (select device as name, count(distinct visitor) as n from v group by device) x)
  ) into r;
  return r;
end $$;

revoke all on function public.track_visit(uuid, uuid, text, text, text, text, text), public.forget_visitor(uuid), public.site_report(int) from public;
grant execute on function public.track_visit(uuid, uuid, text, text, text, text, text), public.forget_visitor(uuid) to anon, authenticated;
revoke all on function public.site_report(int) from anon;
grant execute on function public.site_report(int) to authenticated;

-- 2) Registro de acesso: data, hora e IP de cada login, por 6 meses (art. 15 do Marco Civil da Internet).
-- Fica no esquema privado: ninguém lê pelo app.
create table private.access_log (
  session_id uuid primary key,
  user_id uuid not null,
  ip inet,
  started_at timestamptz not null,
  last_at timestamptz not null
);
create index access_log_last on private.access_log (last_at);
alter table private.access_log enable row level security;
revoke all on private.access_log from public, anon, authenticated;

create function private.keep_access_log() returns void language sql security definer set search_path = '' as $$
  insert into private.access_log (session_id, user_id, ip, started_at, last_at)
  select id, user_id, ip, created_at, greatest(created_at, coalesce(refreshed_at at time zone 'UTC', created_at)) from auth.sessions
  on conflict (session_id) do update set ip = excluded.ip, last_at = excluded.last_at
  where private.access_log.last_at is distinct from excluded.last_at;
$$;
create function private.clean_site_logs() returns void language sql security definer set search_path = '' as $$
  delete from private.access_log where last_at < now() - interval '6 months';
  delete from public.site_visits where at < now() - interval '6 months';
$$;
revoke all on function private.keep_access_log(), private.clean_site_logs() from public, anon, authenticated;

select cron.schedule('access-log', '*/10 * * * *', 'select private.keep_access_log()');
select cron.schedule('clean-site-logs', '40 6 * * *', 'select private.clean_site_logs()');
