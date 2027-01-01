-- A foto de um ponto do mapa passa a vir sozinha. O teto conta lugares pagos, e não buscas: um ponto traz 1, uma busca na região traz até 3.
create or replace function public.claim_place_lookup(_couple_id uuid, _key text, _scope text, _lat double precision, _lng double precision, _cap int, _each int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  _today timestamptz := date_trunc('day', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo';
  _reach double precision := case when _scope = 'point' then 0.003 else 0.25 end;
  _cost int := case when _scope = 'point' then 1 else 3 end;
  _row public.place_lookups;
  _created boolean := false;
begin
  -- Dois pedidos ao mesmo tempo não pagam duas buscas.
  perform pg_advisory_xact_lock(hashtext('place_lookups'));
  -- A foto do Google vence, e quem não foi achado pode aparecer depois.
  delete from public.place_lookups where created_at < now() - interval '30 days' or (status = 'ready' and items = '[]'::jsonb and created_at < now() - interval '3 days');
  -- Quem fechou a janela antes do fim já pagou: a resposta continua esperando por um dia.
  update public.place_lookups set status = 'failed' where status = 'searching' and created_at < now() - case when run_id is null then interval '5 minutes' else interval '1 day' end;

  select * into _row from public.place_lookups
  where key = _key and scope = _scope and status <> 'failed' and abs(lat - _lat) < _reach and abs(lng - _lng) < _reach
  order by created_at desc limit 1;

  if _row.id is null
    and (select coalesce(sum(case when scope = 'point' then 1 else 3 end), 0) from public.place_lookups where created_at >= _today) + _cost <= _cap
    and (select coalesce(sum(case when scope = 'point' then 1 else 3 end), 0) from public.place_lookups where created_at >= _today and asked_by = _couple_id) + _cost <= _each then
    insert into public.place_lookups (key, scope, lat, lng, asked_by) values (_key, _scope, _lat, _lng, _couple_id) returning * into _row;
    _created := true;
  end if;
  return jsonb_build_object('created', _created, 'id', _row.id, 'status', _row.status, 'run_id', _row.run_id, 'items', coalesce(_row.items, '[]'::jsonb));
end $$;
