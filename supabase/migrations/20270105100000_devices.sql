-- Aparelhos em que a conta está aberta, para a pessoa ver e desconectar em Configurações.
-- O celular manda a posição e recebe avisos sem depender da sessão: guardar de qual sessão veio permite parar os dois ao desconectar.
alter table public.couple_where add column session_id uuid;
alter table public.push_devices add column session_id uuid;

create or replace function public.couple_where_device() returns text language plpgsql security definer set search_path = public as $$
declare _token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  update public.couple_where set token_hash = encode(sha256(convert_to(_token, 'UTF8')), 'hex'), session_id = (auth.jwt() ->> 'session_id')::uuid where user_id = auth.uid();
  return case when found then _token end;
end $$;

create or replace function public.save_push_device(_token text, _lang text) returns void language plpgsql security definer set search_path = public as $$
declare _session uuid := (auth.jwt() ->> 'session_id')::uuid;
begin
  if auth.uid() is null then raise exception 'sem sessão'; end if;
  insert into public.push_devices (token, user_id, lang, session_id) values (_token, auth.uid(), case when _lang = 'en' then 'en' else 'pt' end, _session)
  on conflict (token) do update set user_id = excluded.user_id, lang = excluded.lang, session_id = excluded.session_id, seen_at = now();
  -- Uma conta não acumula celulares sem fim.
  delete from public.push_devices where user_id = auth.uid() and token not in (select token from public.push_devices where user_id = auth.uid() order by seen_at desc limit 10);
end $$;

-- Só os da própria pessoa. O endereço de internet não sai daqui.
create function public.my_devices() returns table (id uuid, agent text, created_at timestamptz, seen_at timestamptz, current boolean)
language sql stable security definer set search_path = public as $$
  select s.id, left(s.user_agent, 400), s.created_at, greatest(s.created_at, s.refreshed_at at time zone 'utc'), s.id = (auth.jwt() ->> 'session_id')::uuid
  from auth.sessions s
  where s.user_id = auth.uid() and (s.not_after is null or s.not_after > now())
  order by 4 desc limit 60
$$;
revoke all on function public.my_devices() from public, anon;
grant execute on function public.my_devices() to authenticated;

-- Desconecta um aparelho, ou todos menos este quando não diz qual. O aparelho em uso sai pelo botão Sair, nunca por aqui.
create function public.drop_devices(_id uuid default null) returns integer language plpgsql security definer set search_path = public as $$
declare _me uuid := auth.uid(); _here uuid := (auth.jwt() ->> 'session_id')::uuid; _gone uuid[]; _app boolean;
begin
  if _me is null or _here is null then raise exception 'sem sessão'; end if;
  with d as (delete from auth.sessions s where s.user_id = _me and s.id <> _here and (_id is null or s.id = _id) returning s.id, s.user_agent)
  select array_agg(d.id), bool_or(d.user_agent like '%; wv)%') into _gone, _app from d;
  if _gone is null then return 0; end if;
  -- Registro antigo, sem sessão anotada: sai junto quando o que foi desconectado é um app.
  delete from public.push_devices where user_id = _me and (session_id = any(_gone) or (session_id is null and _app));
  delete from public.couple_where where user_id = _me and token_hash is not null and (session_id = any(_gone) or (session_id is null and _app));
  return cardinality(_gone);
end $$;
revoke all on function public.drop_devices(uuid) from public, anon;
grant execute on function public.drop_devices(uuid) to authenticated;
