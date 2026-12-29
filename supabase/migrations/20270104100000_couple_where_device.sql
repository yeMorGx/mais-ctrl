-- O app Android manda a posição com o app fechado, sem a sessão da pessoa. Usa um código que só serve para isso.
-- Guarda só o resumo do código. Ele some junto com a linha quando a pessoa para.
alter table public.couple_where add column token_hash text unique;

-- Cria o código para quem já está ligado. Chamar de novo troca o anterior.
create or replace function public.couple_where_device() returns text language plpgsql security definer set search_path = public as $$
declare _token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  update public.couple_where set token_hash = encode(sha256(convert_to(_token, 'UTF8')), 'hex') where user_id = auth.uid();
  return case when found then _token end;
end $$;
revoke all on function public.couple_where_device() from public, anon;
grant execute on function public.couple_where_device() to authenticated;

-- Falso: o código não vale mais, e o app para de mandar. Nunca liga a localização de ninguém.
create or replace function public.couple_where_ping(_token text, _lat double precision, _lng double precision, _accuracy real)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  update public.couple_where set lat = _lat, lng = _lng, accuracy = _accuracy where token_hash = encode(sha256(convert_to(_token, 'UTF8')), 'hex');
  return found;
end $$;
revoke all on function public.couple_where_ping(text, double precision, double precision, real) from public;
grant execute on function public.couple_where_ping(text, double precision, double precision, real) to anon, authenticated;

-- "Parar" no aviso do celular: apaga a posição.
create or replace function public.couple_where_quit(_token text) returns boolean language plpgsql security definer set search_path = public as $$
begin
  delete from public.couple_where where token_hash = encode(sha256(convert_to(_token, 'UTF8')), 'hex');
  return found;
end $$;
revoke all on function public.couple_where_quit(text) from public;
grant execute on function public.couple_where_quit(text) to anon, authenticated;

-- `always`: a pessoa aparece mesmo com o app fechado. Mudar o que a função devolve exige criar de novo.
drop function public.couple_whereabouts(uuid);
create function public.couple_whereabouts(_couple_id uuid)
returns table (user_id uuid, lat double precision, lng double precision, accuracy real, seen_at timestamptz, always boolean)
language sql stable security definer set search_path = public as $$
  with here as (
    select w.* from public.couple_where w join public.couples c on c.id = w.couple_id
    where w.couple_id = _couple_id and public.is_couple_member(_couple_id, auth.uid())
      and ((w.user_id = c.owner_id and w.with_id = c.partner_id) or (w.user_id = c.partner_id and w.with_id = c.owner_id))
  ), seen as (
    select h.*, h.seen_at > now() - interval '24 hours' and (h.user_id = auth.uid() or (select count(*) from here) = 2) as show from here h
  )
  select s.user_id, case when s.show then s.lat end, case when s.show then s.lng end, case when s.show then s.accuracy end, case when s.show then s.seen_at end, s.token_hash is not null from seen s
$$;
revoke all on function public.couple_whereabouts(uuid) from public, anon;
grant execute on function public.couple_whereabouts(uuid) to authenticated;
