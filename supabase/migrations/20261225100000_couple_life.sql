-- Couple a dois: desejos, lugares, encontros e datas.
-- Regra principal: o que um prepara de presente para o outro nunca chega ao aparelho de quem vai ganhar.

-- Um paga, os dois usam. Mesma regra do Premium do painel. Só responde a quem é do casal.
create or replace function public.couple_is_premium(_couple_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_couple_member(_couple_id, auth.uid()) and exists (
    select 1 from public.couples c join public.user_subscriptions s on s.user_id in (c.owner_id, c.partner_id)
    where c.id = _couple_id and (
      (s.plan::text = 'lifetime' and s.status::text = 'active')
      or (s.plan::text = 'premium' and (s.status::text = 'active'
        or (s.status::text = 'canceled' and (s.current_period_end is null or s.current_period_end > now()))))))
$$;
revoke all on function public.couple_is_premium(uuid) from public, anon;
grant execute on function public.couple_is_premium(uuid) to authenticated;

-- Quanto o casal quer gastar com encontros por mês.
alter table public.couple_split add column if not exists date_budget numeric(14,2) check (date_budget > 0);

create table if not exists public.couple_wishes (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  member_id uuid not null references auth.users(id) on delete cascade,  -- de quem é o desejo
  title text not null check (char_length(btrim(title)) between 1 and 80),
  kind text not null default 'other' check (kind in ('style', 'beauty', 'tech', 'home', 'book', 'sport', 'outing', 'other')),
  url text check (url ~* '^https?://' and char_length(url) <= 2000),
  image_path text check (char_length(image_path) <= 200),
  price numeric(14,2) check (price >= 0),
  details text check (char_length(details) <= 200),   -- tamanho, cor, modelo
  loved boolean not null default false,               -- quer muito
  given_at timestamptz,
  given_by uuid references auth.users(id) on delete set null,
  opened_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists couple_wishes_couple_idx on public.couple_wishes (couple_id, member_id);

-- O segredo: quem vai dar o quê e quanto já guardou. Só quem dá consegue ler.
-- O título fica copiado: se o desejo for apagado, o cofre não some.
create table if not exists public.couple_gift_plans (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  giver_id uuid not null references auth.users(id) on delete cascade,
  wish_id uuid references public.couple_wishes(id) on delete set null,
  title text not null check (char_length(title) <= 80),
  target numeric(14,2) check (target >= 0),
  saved numeric(14,2) not null default 0 check (saved >= 0),
  created_at timestamptz not null default now(),
  unique (giver_id, wish_id)
);

create table if not exists public.couple_places (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  created_by uuid references auth.users(id) on delete set null,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  kind text not null default 'eat' check (kind in ('eat', 'visit', 'trip')),
  url text check (url ~* '^https?://' and char_length(url) <= 2000),
  instagram text check (instagram ~ '^https://www\.instagram\.com/[A-Za-z0-9._/-]+$' and char_length(instagram) <= 200),
  price numeric(14,2) check (price >= 0),
  note text check (char_length(note) <= 200),
  -- Ponto no mapa, quando o casal marca.
  lat double precision check (lat between -90 and 90),
  lng double precision check (lng between -180 and 180),
  address text check (char_length(address) <= 200),
  visited_on date,
  rating smallint check (rating between 1 and 5),
  again boolean,
  created_at timestamptz not null default now(),
  check ((lat is null) = (lng is null))
);
create index if not exists couple_places_couple_idx on public.couple_places (couple_id);

-- O voto de cada um. "Agora não" só aparece para quem votou.
create table if not exists public.couple_place_votes (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  place_id uuid not null references public.couple_places(id) on delete cascade,
  member_id uuid not null references auth.users(id) on delete cascade,
  want boolean not null,
  created_at timestamptz not null default now(),
  unique (place_id, member_id)
);
create index if not exists couple_place_votes_couple_idx on public.couple_place_votes (couple_id);

create table if not exists public.couple_outings (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  created_by uuid references auth.users(id) on delete set null,
  place_id uuid references public.couple_places(id) on delete set null,
  title text not null check (char_length(btrim(title)) between 1 and 80),
  scheduled_on date not null,
  at_time time,
  amount numeric(14,2) check (amount >= 0),
  payer uuid references auth.users(id) on delete set null,   -- vazio = os dois
  done_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists couple_outings_couple_idx on public.couple_outings (couple_id, scheduled_on);

create table if not exists public.couple_dates (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  created_by uuid references auth.users(id) on delete set null,
  member_id uuid references auth.users(id) on delete cascade,  -- aniversário de quem
  title text not null check (char_length(btrim(title)) between 1 and 60),
  day date not null,
  yearly boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists couple_dates_couple_idx on public.couple_dates (couple_id);

do $$ declare t text; begin
  foreach t in array array['couple_wishes', 'couple_gift_plans', 'couple_places', 'couple_place_votes', 'couple_outings', 'couple_dates'] loop
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;
-- Quem ganha não consegue marcar o próprio desejo como entregue: isso passa por give_wish.
revoke insert, update on public.couple_wishes from authenticated;
grant insert (id, couple_id, member_id, title, kind, url, image_path, price, details, loved) on public.couple_wishes to authenticated;
grant update (title, kind, url, image_path, price, details, loved, opened_at) on public.couple_wishes to authenticated;

drop policy if exists "couple_wishes_read" on public.couple_wishes;
create policy "couple_wishes_read" on public.couple_wishes for select to authenticated using (public.is_couple_member(couple_id, auth.uid()));
drop policy if exists "couple_wishes_add" on public.couple_wishes;
create policy "couple_wishes_add" on public.couple_wishes for insert to authenticated
  with check (member_id = auth.uid() and public.is_couple_member(couple_id, auth.uid()));
drop policy if exists "couple_wishes_edit" on public.couple_wishes;
create policy "couple_wishes_edit" on public.couple_wishes for update to authenticated
  using (member_id = auth.uid() and public.is_couple_member(couple_id, auth.uid())) with check (member_id = auth.uid());
drop policy if exists "couple_wishes_remove" on public.couple_wishes;
create policy "couple_wishes_remove" on public.couple_wishes for delete to authenticated
  using (member_id = auth.uid() and public.is_couple_member(couple_id, auth.uid()));

drop policy if exists "couple_gift_plans_giver" on public.couple_gift_plans;
create policy "couple_gift_plans_giver" on public.couple_gift_plans for all to authenticated
  using (giver_id = auth.uid() and public.is_couple_member(couple_id, auth.uid()))
  with check (giver_id = auth.uid() and public.is_couple_member(couple_id, auth.uid())
    and (wish_id is null or exists (select 1 from public.couple_wishes w where w.id = wish_id and w.couple_id = couple_gift_plans.couple_id and w.member_id <> auth.uid())));

drop policy if exists "couple_places_members" on public.couple_places;
create policy "couple_places_members" on public.couple_places for all to authenticated
  using (public.is_couple_member(couple_id, auth.uid()))
  with check (public.is_couple_member(couple_id, auth.uid()) and (created_by is null or public.is_couple_member(couple_id, created_by)));

drop policy if exists "couple_place_votes_read" on public.couple_place_votes;
create policy "couple_place_votes_read" on public.couple_place_votes for select to authenticated
  using ((member_id = auth.uid() or want) and public.is_couple_member(couple_id, auth.uid()));
drop policy if exists "couple_place_votes_add" on public.couple_place_votes;
create policy "couple_place_votes_add" on public.couple_place_votes for insert to authenticated
  with check (member_id = auth.uid() and public.is_couple_member(couple_id, auth.uid())
    and exists (select 1 from public.couple_places p where p.id = place_id and p.couple_id = couple_place_votes.couple_id));
drop policy if exists "couple_place_votes_edit" on public.couple_place_votes;
create policy "couple_place_votes_edit" on public.couple_place_votes for update to authenticated
  using (member_id = auth.uid() and public.is_couple_member(couple_id, auth.uid()))
  with check (member_id = auth.uid() and public.is_couple_member(couple_id, auth.uid())
    and exists (select 1 from public.couple_places p where p.id = place_id and p.couple_id = couple_place_votes.couple_id));
drop policy if exists "couple_place_votes_remove" on public.couple_place_votes;
create policy "couple_place_votes_remove" on public.couple_place_votes for delete to authenticated
  using (member_id = auth.uid() and public.is_couple_member(couple_id, auth.uid()));

drop policy if exists "couple_outings_members" on public.couple_outings;
create policy "couple_outings_members" on public.couple_outings for all to authenticated
  using (public.is_couple_member(couple_id, auth.uid()))
  with check (public.is_couple_member(couple_id, auth.uid()) and (payer is null or public.is_couple_member(couple_id, payer))
    and (created_by is null or public.is_couple_member(couple_id, created_by))
    and (place_id is null or exists (select 1 from public.couple_places p where p.id = place_id and p.couple_id = couple_outings.couple_id)));

drop policy if exists "couple_dates_members" on public.couple_dates;
create policy "couple_dates_members" on public.couple_dates for all to authenticated
  using (public.is_couple_member(couple_id, auth.uid()))
  with check (public.is_couple_member(couple_id, auth.uid()) and (member_id is null or public.is_couple_member(couple_id, member_id))
    and (created_by is null or public.is_couple_member(couple_id, created_by)));

-- Grátis: 5 desejos por pessoa e 5 lugares por casal. Encontros e o cofre do presente são do Premium.
create or replace function public.couple_life_limits() returns trigger
language plpgsql security definer set search_path = public as $$
declare _used int;
begin
  if public.couple_is_premium(new.couple_id) then return new; end if;
  if tg_table_name = 'couple_wishes' then
    select count(*) into _used from public.couple_wishes where couple_id = new.couple_id and member_id = new.member_id and given_at is null;
    if _used >= 5 then raise exception 'premium_wishes'; end if;
  elsif tg_table_name = 'couple_places' then
    select count(*) into _used from public.couple_places where couple_id = new.couple_id and visited_on is null;
    if _used >= 5 then raise exception 'premium_places'; end if;
  elsif tg_table_name = 'couple_outings' then
    raise exception 'premium_outings';
  elsif tg_table_name = 'couple_gift_plans' then
    if new.saved > (case when tg_op = 'UPDATE' then old.saved else 0 end) then raise exception 'premium_vault'; end if;
  end if;
  return new;
end $$;
revoke all on function public.couple_life_limits() from public, anon, authenticated;
drop trigger if exists couple_wishes_limit on public.couple_wishes;
create trigger couple_wishes_limit before insert on public.couple_wishes for each row execute function public.couple_life_limits();
drop trigger if exists couple_places_limit on public.couple_places;
create trigger couple_places_limit before insert on public.couple_places for each row execute function public.couple_life_limits();
drop trigger if exists couple_outings_limit on public.couple_outings;
create trigger couple_outings_limit before insert on public.couple_outings for each row execute function public.couple_life_limits();
drop trigger if exists couple_gift_plans_limit on public.couple_gift_plans;
create trigger couple_gift_plans_limit before insert or update of saved on public.couple_gift_plans for each row execute function public.couple_life_limits();

-- Entregar: o desejo vira um pacote fechado na tela de quem ganhou, e o plano secreto acaba.
create or replace function public.give_wish(_wish_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.couple_wishes w set given_at = now(), given_by = auth.uid()
  where w.id = _wish_id and w.given_at is null and w.member_id <> auth.uid() and public.is_couple_member(w.couple_id, auth.uid());
  if not found then raise exception 'Desejo não encontrado'; end if;
  delete from public.couple_gift_plans where wish_id = _wish_id and giver_id = auth.uid();
end $$;
revoke all on function public.give_wish(uuid) from public, anon;
grant execute on function public.give_wish(uuid) to authenticated;

-- Quem sai do espaço leva o que é pessoal: desejos, votos, planos de presente e o próprio aniversário.
-- Ao excluir a conta isso já acontece sozinho, pela ligação com auth.users.
create or replace function public.leave_couple(_couple_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.couples set partner_id = null, status = 'pending', updated_at = now()
  where id = _couple_id and partner_id = auth.uid();
  if not found then raise exception 'Você não faz parte deste espaço'; end if;
  delete from public.couple_wishes where couple_id = _couple_id and member_id = auth.uid();
  delete from public.couple_gift_plans where couple_id = _couple_id and giver_id = auth.uid();
  delete from public.couple_place_votes where couple_id = _couple_id and member_id = auth.uid();
  delete from public.couple_dates where couple_id = _couple_id and member_id = auth.uid();
end $$;
revoke all on function public.leave_couple(uuid) from public, anon;
grant execute on function public.leave_couple(uuid) to authenticated;
