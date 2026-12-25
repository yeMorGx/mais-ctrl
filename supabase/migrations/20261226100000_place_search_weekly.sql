-- Sugestões de lugares: uma busca por semana em cada região (era por dia). `day` passa a ser a segunda-feira da semana.
-- O teto de gasto do site e o limite por casal continuam por dia: quem troca de região não espera a semana virar.
update public.place_suggestions set day = date_trunc('week', day)::date;

create or replace function public.claim_place_search(_couple_id uuid, _lat double precision, _lng double precision, _cap int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  _today date := (now() at time zone 'America/Sao_Paulo')::date;
  _week date := date_trunc('week', now() at time zone 'America/Sao_Paulo')::date;
  _row public.place_suggestions;
  _last public.place_suggestions;
  _created boolean := false;
begin
  -- Dois casais ao mesmo tempo não pagam duas buscas.
  perform pg_advisory_xact_lock(hashtext('place_suggestions'));
  delete from public.place_suggestions where day < _week - 7;
  update public.place_suggestions set status = 'failed' where status = 'searching' and created_at < now() - interval '10 minutes';

  select * into _row from public.place_suggestions
  where day = _week and status <> 'failed' and abs(lat - _lat) < 0.16 and abs(lng - _lng) < 0.16
  order by abs(lat - _lat) + abs(lng - _lng) limit 1;

  if _row.id is null
    and (select count(*) from public.place_suggestions where (created_at at time zone 'America/Sao_Paulo')::date = _today) < _cap
    and not exists (select 1 from public.place_suggestions where (created_at at time zone 'America/Sao_Paulo')::date = _today and asked_by = _couple_id) then
    insert into public.place_suggestions (day, lat, lng, asked_by) values (_week, _lat, _lng, _couple_id) returning * into _row;
    _created := true;
  end if;

  select * into _last from public.place_suggestions
  where status = 'ready' and abs(lat - _lat) < 0.16 and abs(lng - _lng) < 0.16
  order by day desc, abs(lat - _lat) + abs(lng - _lng) limit 1;

  return jsonb_build_object('created', _created, 'id', _row.id, 'status', _row.status, 'run_id', _row.run_id, 'day', _last.day, 'items', coalesce(_last.items, '[]'::jsonb));
end $$;
revoke all on function public.claim_place_search(uuid, double precision, double precision, int) from public, anon, authenticated;
grant execute on function public.claim_place_search(uuid, double precision, double precision, int) to service_role;
