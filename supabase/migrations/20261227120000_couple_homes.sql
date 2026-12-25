-- A casa no mapa do casal: uma dos dois (member_id vazio) ou a de cada um. Os dois veem; cada um mexe na sua e na que é dos dois.
create table public.couple_homes (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  member_id uuid references auth.users(id) on delete cascade,
  created_by uuid references auth.users(id) on delete set null,
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  address text check (char_length(address) <= 200),
  created_at timestamptz not null default now()
);
create unique index couple_homes_one on public.couple_homes (couple_id, coalesce(member_id, '00000000-0000-0000-0000-000000000000'::uuid));
create index couple_homes_member on public.couple_homes (member_id);
create index couple_homes_author on public.couple_homes (created_by);

alter table public.couple_homes enable row level security;
revoke all on public.couple_homes from anon, authenticated;
grant select, insert, update, delete on public.couple_homes to authenticated;
grant all on public.couple_homes to service_role;
create policy "couple_homes_read" on public.couple_homes for select to authenticated using (public.is_couple_member(couple_id, (select auth.uid())));
create policy "couple_homes_add" on public.couple_homes for insert to authenticated with check (
  public.is_couple_member(couple_id, (select auth.uid())) and (member_id is null or member_id = (select auth.uid())) and created_by = (select auth.uid())
);
create policy "couple_homes_edit" on public.couple_homes for update to authenticated
  using (public.is_couple_member(couple_id, (select auth.uid())) and (member_id is null or member_id = (select auth.uid())))
  with check (public.is_couple_member(couple_id, (select auth.uid())) and (member_id is null or member_id = (select auth.uid())));
create policy "couple_homes_remove" on public.couple_homes for delete to authenticated
  using (public.is_couple_member(couple_id, (select auth.uid())) and (member_id is null or member_id = (select auth.uid())));

-- O casal se desfez ou mudou de par: as posições e os endereços somem.
create or replace function public.couple_where_clear() returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from public.couple_where where couple_id = new.id;
  delete from public.couple_homes where couple_id = new.id;
  return null;
end $$;

-- Sugestões da semana com tipo e distância escolhidos pelo casal. Cada combinação é uma busca, dividida entre os casais da mesma região.
alter table public.place_suggestions add column kind text not null default 'all' check (kind in ('all', 'restaurant', 'cafe', 'bar', 'sight', 'nature', 'culture'));
alter table public.place_suggestions add column km int not null default 12 check (km between 1 and 50);

drop function public.claim_place_search(uuid, double precision, double precision, int);
-- `_cap`: teto de buscas do site por dia. `_each`: por casal. `items`: a última desta escolha. `spare`: o que já veio para a região com outras escolhas.
create function public.claim_place_search(_couple_id uuid, _lat double precision, _lng double precision, _cap int, _kind text default 'all', _km int default 12, _each int default 1) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  _today date := (now() at time zone 'America/Sao_Paulo')::date;
  _week date := date_trunc('week', now() at time zone 'America/Sao_Paulo')::date;
  -- Num raio curto, a região de outro casal só serve se for quase o mesmo ponto.
  _reach double precision := case when _km <= 5 then 0.016 else 0.16 end;
  _row public.place_suggestions;
  _last public.place_suggestions;
  _spare jsonb;
  _created boolean := false;
begin
  -- Dois casais ao mesmo tempo não pagam duas buscas.
  perform pg_advisory_xact_lock(hashtext('place_suggestions'));
  delete from public.place_suggestions where day < _week - 7;
  update public.place_suggestions set status = 'failed' where status = 'searching' and created_at < now() - interval '10 minutes';

  select * into _row from public.place_suggestions
  where day = _week and status <> 'failed' and kind = _kind and km = _km and abs(lat - _lat) < _reach and abs(lng - _lng) < _reach
  order by abs(lat - _lat) + abs(lng - _lng) limit 1;

  if _row.id is null
    and (select count(*) from public.place_suggestions where (created_at at time zone 'America/Sao_Paulo')::date = _today) < _cap
    and (select count(*) from public.place_suggestions where (created_at at time zone 'America/Sao_Paulo')::date = _today and asked_by = _couple_id) < _each then
    insert into public.place_suggestions (day, lat, lng, asked_by, kind, km) values (_week, _lat, _lng, _couple_id, _kind, _km) returning * into _row;
    _created := true;
  end if;

  select * into _last from public.place_suggestions
  where status = 'ready' and kind = _kind and km = _km and abs(lat - _lat) < _reach and abs(lng - _lng) < _reach
  order by day desc, abs(lat - _lat) + abs(lng - _lng) limit 1;

  select jsonb_agg(x.item) into _spare from (
    select distinct on (i.item->>'id') i.item from public.place_suggestions p, jsonb_array_elements(p.items) as i(item)
    where p.status = 'ready' and p.id is distinct from _last.id and abs(p.lat - _lat) < 0.16 and abs(p.lng - _lng) < 0.16
    order by i.item->>'id', p.day desc limit 120
  ) x;

  return jsonb_build_object('created', _created, 'id', _row.id, 'status', _row.status, 'run_id', _row.run_id, 'day', _last.day, 'items', coalesce(_last.items, '[]'::jsonb), 'spare', coalesce(_spare, '[]'::jsonb));
end $$;
revoke all on function public.claim_place_search(uuid, double precision, double precision, int, text, int, int) from public, anon, authenticated;
grant execute on function public.claim_place_search(uuid, double precision, double precision, int, text, int, int) to service_role;
