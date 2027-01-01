-- Endereço e foto de um lugar procurado pelo nome, no Google Maps. Cada linha é uma busca paga; a resposta fica guardada para não pagar de novo.
create table public.place_lookups (
  id uuid primary key default gen_random_uuid(),
  key text not null check (char_length(key) between 2 and 120),
  scope text not null check (scope in ('region', 'point')),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  asked_by uuid references public.couples(id) on delete set null,
  status text not null default 'searching' check (status in ('searching', 'ready', 'failed')),
  run_id text,
  items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index place_lookups_key on public.place_lookups (key, scope);
create index place_lookups_couple on public.place_lookups (asked_by, created_at);

-- Só o servidor lê e grava.
alter table public.place_lookups enable row level security;
revoke all on public.place_lookups from public, anon, authenticated;
grant all on public.place_lookups to service_role;

-- `_cap`: teto de buscas do app por dia. `_each`: por casal. Sem `id` na resposta: o limite do dia acabou.
create function public.claim_place_lookup(_couple_id uuid, _key text, _scope text, _lat double precision, _lng double precision, _cap int, _each int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  _today timestamptz := date_trunc('day', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo';
  _reach double precision := case when _scope = 'point' then 0.003 else 0.25 end;
  _row public.place_lookups;
  _created boolean := false;
begin
  -- Dois pedidos ao mesmo tempo não pagam duas buscas.
  perform pg_advisory_xact_lock(hashtext('place_lookups'));
  -- A foto do Google vence, e quem não foi achado pode aparecer depois.
  delete from public.place_lookups where created_at < now() - interval '30 days' or (status = 'ready' and items = '[]'::jsonb and created_at < now() - interval '3 days');
  update public.place_lookups set status = 'failed' where status = 'searching' and created_at < now() - interval '5 minutes';

  select * into _row from public.place_lookups
  where key = _key and scope = _scope and status <> 'failed' and abs(lat - _lat) < _reach and abs(lng - _lng) < _reach
  order by created_at desc limit 1;

  if _row.id is null
    and (select count(*) from public.place_lookups where created_at >= _today) < _cap
    and (select count(*) from public.place_lookups where created_at >= _today and asked_by = _couple_id) < _each then
    insert into public.place_lookups (key, scope, lat, lng, asked_by) values (_key, _scope, _lat, _lng, _couple_id) returning * into _row;
    _created := true;
  end if;
  return jsonb_build_object('created', _created, 'id', _row.id, 'status', _row.status, 'run_id', _row.run_id, 'items', coalesce(_row.items, '[]'::jsonb));
end $$;
revoke all on function public.claim_place_lookup(uuid, text, text, double precision, double precision, int, int) from public, anon, authenticated;
grant execute on function public.claim_place_lookup(uuid, text, text, double precision, double precision, int, int) to service_role;
