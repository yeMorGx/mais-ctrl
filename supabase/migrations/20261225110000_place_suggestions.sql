-- Sugestões de lugares perto do casal. Uma busca por dia por região, dividida entre todos os casais dali.
-- Só a função place-suggestions lê e grava. Fica no máximo 7 dias.
create table if not exists public.place_suggestions (
  id uuid primary key default gen_random_uuid(),
  day date not null,
  lat double precision not null check (lat between -90 and 90),   -- arredondado: cerca de 11 km
  lng double precision not null check (lng between -180 and 180),
  asked_by uuid references public.couples(id) on delete set null,
  status text not null default 'searching' check (status in ('searching', 'ready', 'failed')),
  run_id text,
  items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists place_suggestions_day_idx on public.place_suggestions (day);
alter table public.place_suggestions enable row level security;
revoke all on public.place_suggestions from anon, authenticated;
grant all on public.place_suggestions to service_role;

-- A busca de hoje desta região. Se não houver, abre uma, respeitando o teto do dia e uma por casal.
-- `last`: a mais recente que deu certo, para mostrar enquanto a de hoje não chega.
create or replace function public.claim_place_search(_couple_id uuid, _lat double precision, _lng double precision, _cap int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  _day date := (now() at time zone 'America/Sao_Paulo')::date;
  _row public.place_suggestions;
  _last public.place_suggestions;
  _created boolean := false;
begin
  -- Dois casais ao mesmo tempo não pagam duas buscas.
  perform pg_advisory_xact_lock(hashtext('place_suggestions'));
  delete from public.place_suggestions where day < _day - 7;
  update public.place_suggestions set status = 'failed' where status = 'searching' and created_at < now() - interval '10 minutes';

  select * into _row from public.place_suggestions
  where day = _day and status <> 'failed' and abs(lat - _lat) < 0.16 and abs(lng - _lng) < 0.16
  order by abs(lat - _lat) + abs(lng - _lng) limit 1;

  if _row.id is null
    and (select count(*) from public.place_suggestions where day = _day) < _cap
    and not exists (select 1 from public.place_suggestions where day = _day and asked_by = _couple_id) then
    insert into public.place_suggestions (day, lat, lng, asked_by) values (_day, _lat, _lng, _couple_id) returning * into _row;
    _created := true;
  end if;

  select * into _last from public.place_suggestions
  where status = 'ready' and abs(lat - _lat) < 0.16 and abs(lng - _lng) < 0.16
  order by day desc, abs(lat - _lat) + abs(lng - _lng) limit 1;

  return jsonb_build_object('created', _created, 'id', _row.id, 'status', _row.status, 'run_id', _row.run_id, 'day', _last.day, 'items', coalesce(_last.items, '[]'::jsonb));
end $$;
revoke all on function public.claim_place_search(uuid, double precision, double precision, int) from public, anon, authenticated;
grant execute on function public.claim_place_search(uuid, double precision, double precision, int) to service_role;
