-- Avisos do +Couple no celular. O banco percebe o que o par fez e anota em couple_news; a função couple-alerts manda.
alter table public.user_notification_preferences
  -- O que a pessoa desligou, pelo nome do aviso. Vazio: recebe tudo.
  add column push_off text[] not null default '{}' check (cardinality(push_off) <= 200),
  -- Aceite de quem é avisado: o par só fica sabendo que a pessoa chegou, saiu ou está sem bateria se ela ligar isto.
  add column tell_where boolean not null default false;

create table public.couple_news (
  id bigint generated always as identity primary key,
  -- Evita repetir: desmarcar e marcar a mesma conta como paga avisa uma vez.
  key text not null check (char_length(key) <= 200),
  couple_id uuid not null references public.couples(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,   -- quem recebe
  actor_id uuid not null references auth.users(id) on delete cascade,  -- quem fez
  kind text not null,
  data jsonb not null default '{}',
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  unique (user_id, key)
);
create index couple_news_waiting on public.couple_news (created_at) where sent_at is null;
create index couple_news_couple on public.couple_news (couple_id);
create index couple_news_actor on public.couple_news (actor_id);
alter table public.couple_news enable row level security;
revoke all on public.couple_news from anon, authenticated;
grant all on public.couple_news to service_role;

-- Anota o aviso, só para quem tem celular ligado e não desligou esse tipo. Guardar dinheiro e marcos do sonho usam o botão "dream".
create function private.couple_tell(_couple uuid, _actor uuid, _to uuid, _kind text, _key text, _data jsonb default '{}') returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from couples where id = _couple and status = 'active' and _to in (owner_id, partner_id) and _actor in (owner_id, partner_id)) then return false; end if;
  if not exists (select 1 from push_devices where user_id = _to) then return false; end if;
  if exists (select 1 from user_notification_preferences where user_id = _to
    and (not push_couple or (case when _kind in ('saved', 'step') then 'dream' else _kind end) = any (push_off))) then return false; end if;
  insert into couple_news (couple_id, user_id, actor_id, kind, key, data) values (_couple, _to, _actor, _kind, _key, _data) on conflict (user_id, key) do nothing;
  return found;
end $$;
create function private.couple_other(_couple uuid, _me uuid) returns uuid language sql stable security definer set search_path = public as $$
  select case when owner_id = _me then partner_id when partner_id = _me then owner_id end from couples where id = _couple
$$;
revoke all on function private.couple_tell(uuid, uuid, uuid, text, text, jsonb), private.couple_other(uuid, uuid) from public, anon, authenticated;

-- Desejo, lugar, sonho, conta paga e presente. Um aviso que falha nunca impede a pessoa de salvar.
create function private.couple_news_from_row() returns trigger language plpgsql security definer set search_path = public as $$
declare _me uuid; _other uuid; _name text; _amount numeric; _target numeric; _total numeric; _pct int; _step int; _to uuid;
begin
  if tg_table_name = 'couple_wishes' then
    if tg_op = 'INSERT' then
      _other := private.couple_other(new.couple_id, new.member_id);
      perform private.couple_tell(new.couple_id, new.member_id, _other, 'wish', 'wish:' || new.id, jsonb_build_object('name', new.title));
    elsif old.given_at is null and new.given_at is not null and new.given_by <> new.member_id then
      -- Sem o nome: o presente é surpresa até abrir.
      perform private.couple_tell(new.couple_id, new.given_by, new.member_id, 'gift', 'gift:' || new.id);
    end if;
  elsif tg_table_name = 'couple_places' then
    -- Lugar que já foi visitado entra como lembrança, não como convite.
    if new.created_by is not null and new.visited_on is null then
      perform private.couple_tell(new.couple_id, new.created_by, private.couple_other(new.couple_id, new.created_by), 'place', 'place:' || new.id, jsonb_build_object('name', new.name));
    end if;
  elsif tg_table_name = 'couple_dreams' then
    perform private.couple_tell(new.couple_id, new.created_by, private.couple_other(new.couple_id, new.created_by), 'dream', 'dream:' || new.id, jsonb_build_object('name', new.name));
  elsif tg_table_name = 'couple_dream_contributions' then
    select name, target_amount into _name, _target from couple_dreams where id = new.dream_id;
    select coalesce(sum(amount), 0) into _total from couple_dream_contributions where dream_id = new.dream_id;
    if new.amount > 0 and coalesce(_target, 0) > 0 then
      _pct := least(100, floor(_total * 100 / _target));
      select max(s) into _step from unnest(array[50, 90, 100]) s where _total * 100 >= s * _target and (_total - new.amount) * 100 < s * _target;
      _other := private.couple_other(new.couple_id, new.member_id);
      if _step is not null then
        foreach _to in array array[new.member_id, _other] loop
          perform private.couple_tell(new.couple_id, new.member_id, _to, 'step', 'step:' || new.dream_id || ':' || _step, jsonb_build_object('name', _name, 'pct', _pct, 'missing', greatest(0, _target - _total)));
        end loop;
      else
        perform private.couple_tell(new.couple_id, new.member_id, _other, 'saved', 'saved:' || new.id, jsonb_build_object('name', _name, 'amount', new.amount, 'pct', _pct));
      end if;
    end if;
  elsif tg_table_name = 'couple_bill_months' then
    _me := auth.uid();
    -- Só quando quem marcou foi quem pagou: anotar que o par pagou não é novidade para ele.
    if new.paid_at is not null and new.paid_by = _me and (tg_op = 'INSERT' or old.paid_at is null) then
      select name, coalesce(new.amount, amount) into _name, _amount from couple_bills where id = new.bill_id;
      perform private.couple_tell(new.couple_id, _me, private.couple_other(new.couple_id, _me), 'paid', 'paid:' || new.bill_id || ':' || new.month, jsonb_build_object('name', _name, 'amount', _amount));
    end if;
  elsif tg_table_name = 'couples' then
    if new.status = 'active' and new.partner_id is not null and new.partner_id is distinct from old.partner_id then
      perform private.couple_tell(new.id, new.partner_id, new.owner_id, 'joined', 'joined:' || new.id || ':' || new.partner_id);
    end if;
  end if;
  return null;
exception when others then
  raise warning 'couple_news: %', sqlerrm;
  return null;
end $$;
revoke all on function private.couple_news_from_row() from public, anon, authenticated;
create trigger couple_news_wishes after insert or update of given_at on public.couple_wishes for each row execute function private.couple_news_from_row();
create trigger couple_news_places after insert on public.couple_places for each row execute function private.couple_news_from_row();
create trigger couple_news_dreams after insert on public.couple_dreams for each row execute function private.couple_news_from_row();
create trigger couple_news_saved after insert on public.couple_dream_contributions for each row execute function private.couple_news_from_row();
create trigger couple_news_paid after insert or update of paid_at on public.couple_bill_months for each row execute function private.couple_news_from_row();
create trigger couple_news_joined after update of partner_id, status on public.couples for each row execute function private.couple_news_from_row();

-- "Estou pensando em você". Uma vez a cada 5 minutos. Diz o que aconteceu, para a tela não prometer o que não saiu.
create function public.couple_hug() returns text language plpgsql security definer set search_path = public as $$
declare _me uuid := auth.uid(); _couple uuid; _other uuid;
begin
  select id, private.couple_other(id, _me) into _couple, _other from couples where status = 'active' and partner_id is not null and _me in (owner_id, partner_id) limit 1;
  if _other is null then return 'alone'; end if;
  if exists (select 1 from couple_news where actor_id = _me and kind = 'hug' and created_at > now() - interval '5 minutes') then return 'wait'; end if;
  return case when private.couple_tell(_couple, _me, _other, 'hug', 'hug:' || _me || ':' || extract(epoch from clock_timestamp())::bigint) then 'sent' else 'off' end;
end $$;
revoke all on function public.couple_hug() from public, anon;
grant execute on function public.couple_hug() to authenticated;

-- Onde a pessoa trabalha. Só ela vê; o par recebe apenas "chegou no trabalho", e só com o aceite acima.
create table public.user_work (
  user_id uuid primary key references auth.users(id) on delete cascade,
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  updated_at timestamptz not null default now()
);
alter table public.user_work enable row level security;
revoke all on public.user_work from anon, authenticated;
grant select, insert, update, delete on public.user_work to authenticated;
grant all on public.user_work to service_role;
create policy "user_work_own" on public.user_work for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- O que já foi percebido na última posição. Nada de caminho: só onde está agora.
alter table public.couple_where
  add column spot text check (spot in ('home', 'work')),
  add column near boolean not null default false,
  add column battery smallint check (battery between 0 and 100),
  add column low boolean not null default false;

create function private.meters(_a double precision, _b double precision, _c double precision, _d double precision) returns double precision language sql immutable as $$
  select 12742000 * asin(least(1, sqrt(power(sin(radians(_c - _a) / 2), 2) + cos(radians(_a)) * cos(radians(_c)) * power(sin(radians(_d - _b) / 2), 2))))
$$;

create function private.couple_where_watch() returns trigger language plpgsql security definer set search_path = public as $$
declare _p couple_where; _agreed boolean; _both boolean; _acc real := coalesce(new.accuracy, 0); _home double precision; _work double precision; _gap double precision; _spot text; _hour text := to_char(now(), 'YYYYMMDDHH24');
begin
  if new.lat is null then new.spot := null; new.near := false; return new; end if;
  -- Sinal ruim não serve para dizer que alguém chegou ou saiu.
  if _acc <= 150 then
    select min(private.meters(new.lat, new.lng, h.lat, h.lng)) into _home from couple_homes h where h.couple_id = new.couple_id and (h.member_id is null or h.member_id = new.user_id);
    select private.meters(new.lat, new.lng, w.lat, w.lng) into _work from user_work w where w.user_id = new.user_id;
    -- Entra perto e só sai bem mais longe, para o sinal que balança não avisar várias vezes.
    _spot := case
      when _home <= 100 + _acc / 3 then 'home'
      when _work <= 100 + _acc / 3 then 'work'
      when old.spot = 'home' and _home <= 300 then 'home'
      when old.spot = 'work' and _work <= 300 then 'work' end;
    new.spot := _spot;
  end if;

  select * into _p from couple_where where user_id = new.with_id and with_id = new.user_id and couple_id = new.couple_id;
  select coalesce((select tell_where from user_notification_preferences where user_id = new.user_id), false) into _agreed;
  -- A primeira posição depois de ligar só marca onde a pessoa já estava.
  if _p.user_id is null or old.lat is null then return new; end if;

  _gap := case when _p.lat is not null and _p.seen_at > now() - interval '10 minutes' then private.meters(new.lat, new.lng, _p.lat, _p.lng) end;
  if _agreed and new.spot is distinct from old.spot and coalesce(_gap, 1e9) > 300 then
    if new.spot is not null then perform private.couple_tell(new.couple_id, new.user_id, new.with_id, 'arrive', 'arrive:' || new.user_id || ':' || new.spot || ':' || _hour, jsonb_build_object('at', new.spot));
    elsif old.spot = 'work' then perform private.couple_tell(new.couple_id, new.user_id, new.with_id, 'left', 'left:' || new.user_id || ':' || _hour); end if;
  end if;

  if _acc <= 150 and _gap is not null then
    if _gap <= 300 then
      select _agreed and coalesce((select tell_where from user_notification_preferences where user_id = new.with_id), false) into _both;
      -- Em casa ou no trabalho, estar perto é o normal.
      if _both and not old.near and not _p.near and new.spot is null and _p.spot is null
        and not exists (select 1 from couple_news where couple_id = new.couple_id and kind = 'near' and created_at > now() - interval '3 hours') then
        perform private.couple_tell(new.couple_id, new.user_id, new.with_id, 'near', 'near:' || new.couple_id || ':' || _hour);
        perform private.couple_tell(new.couple_id, new.with_id, new.user_id, 'near', 'near:' || new.couple_id || ':' || _hour);
      end if;
      new.near := true;
    elsif _gap > 1500 then new.near := false; end if;
  end if;

  -- Vazio: carregando, ou aplicativo antigo que não manda.
  if new.battery <= 15 then
    if _agreed and not old.low then perform private.couple_tell(new.couple_id, new.user_id, new.with_id, 'battery', 'battery:' || new.user_id || ':' || _hour, jsonb_build_object('level', new.battery)); end if;
    new.low := true;
  elsif new.battery is null or new.battery >= 25 then new.low := false; end if;
  return new;
exception when others then
  raise warning 'couple_where_watch: %', sqlerrm;
  return new;
end $$;
revoke all on function private.couple_where_watch(), private.meters(double precision, double precision, double precision, double precision) from public, anon, authenticated;
-- O nome vem depois de couple_where_stamp: a hora já está certa quando esta roda.
create trigger couple_where_watch before update of lat, lng on public.couple_where for each row execute function private.couple_where_watch();

-- O celular passa a dizer também a bateria. Quem ainda não atualizou o app continua mandando sem ela.
drop function public.couple_where_ping(text, double precision, double precision, real);
create function public.couple_where_ping(_token text, _lat double precision, _lng double precision, _accuracy real, _battery int default null)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  update public.couple_where set lat = _lat, lng = _lng, accuracy = _accuracy, battery = case when _battery between 0 and 100 then _battery end
  where token_hash = encode(sha256(convert_to(_token, 'UTF8')), 'hex');
  return found;
end $$;
revoke all on function public.couple_where_ping(text, double precision, double precision, real, int) from public;
grant execute on function public.couple_where_ping(text, double precision, double precision, real, int) to anon, authenticated;

-- De 22h às 7h só o mapa avisa na hora; o resto espera a manhã. O que a pessoa adiciona em sequência espera 3 minutos para sair em um aviso só.
create function private.couple_news_ready() returns setof public.couple_news language sql stable security definer set search_path = public as $$
  select n.* from public.couple_news n where n.sent_at is null and (
    n.kind in ('arrive', 'left', 'battery', 'near')
    or (extract(hour from now() at time zone 'America/Sao_Paulo') between 7 and 21 and (
      n.kind in ('hug', 'gift', 'joined', 'step')
      or not exists (select 1 from public.couple_news m where m.user_id = n.user_id and m.kind = n.kind and m.sent_at is null and m.created_at > now() - interval '3 minutes')
    ))
  )
$$;
revoke all on function private.couple_news_ready() from public, anon, authenticated;

-- Entrega à função o que está pronto e já marca, para duas chamadas juntas não mandarem em dobro. Chegada antiga não interessa mais.
create function public.claim_couple_news() returns setof public.couple_news language sql security definer set search_path = public as $$
  with taken as (
    update public.couple_news set sent_at = now()
    where id in (select n.id from public.couple_news n where n.sent_at is null and n.id in (select id from private.couple_news_ready()) for update skip locked) returning *
  )
  select * from taken where kind not in ('arrive', 'left', 'battery', 'near') or created_at > now() - interval '20 minutes' order by id
$$;
revoke all on function public.claim_couple_news() from public, anon, authenticated;
grant execute on function public.claim_couple_news() to service_role;

-- A cada minuto, e só quando há algo para mandar. Todo dia às 8h de Brasília (11:00 UTC), as datas e as contas.
select cron.schedule('couple-alerts', '* * * * *', $$
  select net.http_post(
    url := 'https://odiyieecbvospaqmbyjf.supabase.co/functions/v1/couple-alerts',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select value from private.app_secrets where key = 'cron_secret')),
    body := '{}'::jsonb
  ) where exists (select 1 from private.couple_news_ready());
$$);
select cron.schedule('couple-alerts-daily', '0 11 * * *', $$
  select net.http_post(
    url := 'https://odiyieecbvospaqmbyjf.supabase.co/functions/v1/couple-alerts?daily=1',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select value from private.app_secrets where key = 'cron_secret')),
    body := '{}'::jsonb
  );
$$);
notify pgrst, 'reload schema';
