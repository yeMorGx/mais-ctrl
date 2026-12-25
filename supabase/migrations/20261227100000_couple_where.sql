-- Localização do casal no mapa. Cada pessoa liga a sua; a posição só sai do banco quando as duas estão ligadas.
-- A linha existir quer dizer "ligada". Guarda só a última posição, e desligar apaga.
create table public.couple_where (
  user_id uuid primary key references auth.users(id) on delete cascade,
  couple_id uuid not null references public.couples(id) on delete cascade,
  -- Para quem a pessoa aceitou aparecer. Se o par mudar, o aceite não vale para o novo.
  with_id uuid not null references auth.users(id) on delete cascade,
  lat double precision check (lat between -90 and 90),
  lng double precision check (lng between -180 and 180),
  accuracy real check (accuracy >= 0),
  seen_at timestamptz,
  created_at timestamptz not null default now(),
  constraint couple_where_point check ((lat is null) = (lng is null)),
  constraint couple_where_two check (user_id <> with_id)
);
create index couple_where_couple on public.couple_where (couple_id);
create index couple_where_with on public.couple_where (with_id);

alter table public.couple_where enable row level security;
revoke all on public.couple_where from anon, authenticated;
grant select, insert, update, delete on public.couple_where to authenticated;

-- Direto na tabela, cada um só alcança a própria linha. A do par sai pela função abaixo.
create policy "couple_where_read_own" on public.couple_where for select to authenticated using (user_id = (select auth.uid()));
create policy "couple_where_stop" on public.couple_where for delete to authenticated using (user_id = (select auth.uid()));
create policy "couple_where_start" on public.couple_where for insert to authenticated with check (
  user_id = (select auth.uid()) and public.is_couple_member(couple_id, (select auth.uid())) and public.is_couple_member(couple_id, with_id)
);
create policy "couple_where_move" on public.couple_where for update to authenticated using (user_id = (select auth.uid())) with check (
  user_id = (select auth.uid()) and public.is_couple_member(couple_id, (select auth.uid())) and public.is_couple_member(couple_id, with_id)
);

-- A hora é a do servidor, não a do aparelho.
create or replace function public.couple_where_stamp() returns trigger language plpgsql set search_path = public as $$
begin
  new.seen_at := case when new.lat is null then null else now() end;
  return new;
end $$;
create trigger couple_where_stamp before insert or update on public.couple_where for each row execute function public.couple_where_stamp();

-- Quem está ligado, e onde. O ponto do par só vem se eu também estiver ligado, e se tiver menos de 24 horas.
create or replace function public.couple_whereabouts(_couple_id uuid)
returns table (user_id uuid, lat double precision, lng double precision, accuracy real, seen_at timestamptz)
language sql stable security definer set search_path = public as $$
  with here as (
    select w.* from public.couple_where w join public.couples c on c.id = w.couple_id
    where w.couple_id = _couple_id and public.is_couple_member(_couple_id, auth.uid())
      and ((w.user_id = c.owner_id and w.with_id = c.partner_id) or (w.user_id = c.partner_id and w.with_id = c.owner_id))
  ), seen as (
    select h.*, h.seen_at > now() - interval '24 hours' and (h.user_id = auth.uid() or (select count(*) from here) = 2) as show from here h
  )
  select s.user_id, case when s.show then s.lat end, case when s.show then s.lng end, case when s.show then s.accuracy end, case when s.show then s.seen_at end from seen s
$$;
revoke all on function public.couple_whereabouts(uuid) from public, anon;
grant execute on function public.couple_whereabouts(uuid) to authenticated;

-- O casal se desfez ou mudou de par: as posições somem.
create or replace function public.couple_where_clear() returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from public.couple_where where couple_id = new.id;
  return null;
end $$;
revoke all on function public.couple_where_clear() from public, anon, authenticated;
create trigger couple_where_clear after update on public.couples for each row
  when (old.status is distinct from new.status or old.partner_id is distinct from new.partner_id or old.owner_id is distinct from new.owner_id)
  execute function public.couple_where_clear();
