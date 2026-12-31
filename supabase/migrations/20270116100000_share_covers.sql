-- +Share: uma pessoa pode pagar por outras, que não precisam ter conta. A lista guarda os nomes (vazio = sem nome);
-- a parte conta por pessoa: quem paga, mais as da lista. O convite pode ser para uma delas, que assume o próprio lugar.
alter table public.shared_subscription_partners add column covers text[] not null default '{}'
  constraint share_covers_size check (cardinality(covers) <= 9 and array_position(covers, null) is null and char_length(array_to_string(covers, '')) <= 400);
alter table public.invites add column covered_by uuid references public.shared_subscription_partners(id) on delete set null,
  add column covered_name text constraint invites_covered_name_size check (char_length(covered_name) <= 60);
create index invites_covered_by on public.invites (covered_by) where covered_by is not null;

-- Lugar do convidado na lista de quem paga por ele, ou null. Se o nome mudou depois do convite, vale quando só há uma pessoa.
create function private.share_covered_at(p_covers text[], p_name text) returns int language sql immutable set search_path = '' as $$
  select coalesce(array_position(p_covers, p_name), case when cardinality(p_covers) = 1 then 1 end)
$$;
revoke all on function private.share_covered_at(text[], text) from public, anon, authenticated;

create or replace function public.get_share_invite(p_token text)
returns json
language plpgsql
stable security definer
set search_path = public
as $$
declare
  inv public.invites%rowtype;
  sub public.shared_subscriptions%rowtype;
  inviter text;
  n int;
begin
  select * into inv from public.invites where token = p_token limit 1;
  if not found then
    return null;
  end if;

  select * into sub from public.shared_subscriptions where id = inv.shared_subscription_id;
  if not found then
    return null;
  end if;

  select split_part(coalesce(nullif(full_name, ''), 'Alguém'), ' ', 1) into inviter
    from public.profiles where id = inv.from_user_id;

  select coalesce(sum(1 + cardinality(covers)), 0) into n from public.shared_subscription_partners
    where shared_subscription_id = sub.id;
  -- Quem já está coberto não soma mais um: a tela do convite acrescenta a pessoa que está entrando.
  if inv.status = 'pending' and exists (select 1 from public.shared_subscription_partners p
      where p.id = inv.covered_by and p.shared_subscription_id = sub.id and private.share_covered_at(p.covers, inv.covered_name) is not null) then
    n := n - 1;
  end if;

  return json_build_object(
    'status', inv.status,
    'subscription_id', sub.id,
    'name', sub.name,
    'total_value', sub.total_value,
    'frequency', sub.frequency,
    'renewal_date', sub.renewal_date,
    'split_mode', sub.split_mode,
    'inviter_name', coalesce(inviter, 'Alguém'),
    'partners_count', n,
    'is_partner', exists (
      select 1 from public.shared_subscription_partners
      where shared_subscription_id = sub.id and user_id = auth.uid()
    ),
    'is_owner', coalesce(sub.user_id = auth.uid(), false)
  );
end;
$$;

create or replace function public.accept_share_invite(p_token text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  inv public.invites%rowtype;
  sub public.shared_subscriptions%rowtype;
  payer public.shared_subscription_partners%rowtype;
  my_email text := auth.jwt() ->> 'email';
  my_name text;
  n int;
  at int;
  share numeric := 0;
begin
  if uid is null then
    raise exception 'Faça login para aceitar o convite';
  end if;

  select * into inv from public.invites where token = p_token for update;
  if not found then
    raise exception 'Convite não encontrado';
  end if;

  -- Uma pessoa de cada vez na mesma divisão, para a conta não se perder.
  select * into sub from public.shared_subscriptions where id = inv.shared_subscription_id for update;
  if not found then
    raise exception 'Assinatura não encontrada';
  end if;

  if inv.from_user_id is distinct from sub.user_id then
    raise exception 'Este convite não vale mais';
  end if;

  if sub.user_id = uid then
    raise exception 'Você é o dono desta assinatura';
  end if;

  if exists (select 1 from public.shared_subscription_partners
             where shared_subscription_id = sub.id and user_id = uid) then
    return json_build_object('result', 'already');
  end if;

  if inv.status <> 'pending' then
    raise exception 'Este convite já foi usado';
  end if;

  select coalesce(nullif(full_name, ''), split_part(coalesce(my_email, 'Usuário'), '@', 1))
    into my_name from public.profiles where id = uid;
  my_name := coalesce(my_name, split_part(coalesce(my_email, 'Usuário'), '@', 1));

  -- Alguém pagava por esta pessoa: ela sai da lista e assume o próprio lugar.
  select * into payer from public.shared_subscription_partners where id = inv.covered_by and shared_subscription_id = sub.id;
  at := case when payer.id is not null then private.share_covered_at(payer.covers, inv.covered_name) end;
  if at is not null then
    if sub.split_mode = 'custom' then
      share := trunc(payer.value / (1 + cardinality(payer.covers)), 2);
    end if;
    update public.shared_subscription_partners
      set covers = payer.covers[:at - 1] || payer.covers[at + 1:], value = payer.value - share, updated_at = now()
      where id = payer.id;
  end if;

  select sum(1 + cardinality(covers)) + 1 into n from public.shared_subscription_partners
    where shared_subscription_id = sub.id;
  if sub.split_mode <> 'custom' then
    share := trunc(sub.total_value / coalesce(n, 1), 2);
  end if;

  insert into public.shared_subscription_partners
    (shared_subscription_id, user_id, name, email, value, status)
  values (sub.id, uid, my_name, coalesce(my_email, ''), share, 'active');

  if sub.split_mode <> 'custom' then
    -- a mesma parte por pessoa coberta; os centavos que sobram ficam com o dono, para a soma fechar
    update public.shared_subscription_partners
      set value = share * (1 + cardinality(covers)) + case when user_id = sub.user_id then sub.total_value - share * n else 0 end,
          updated_at = now()
      where shared_subscription_id = sub.id;
  end if;

  update public.invites
    set status = 'accepted', to_email = my_email, accepted_at = now(), updated_at = now()
    where id = inv.id;

  return json_build_object('result', 'accepted', 'value', share, 'name', sub.name, 'split_mode', sub.split_mode);
end;
$$;

-- O e-mail de entrada conta as pessoas cobertas e não pede para definir a parte de quem já entrou com uma.
create or replace function private.join_email_from_row() returns trigger language plpgsql security definer set search_path = public as $$
declare _s shared_subscriptions; _new shared_subscription_partners; _who text; _mine numeric; _people int;
begin
  if tg_table_name = 'invites' then
    select * into _s from shared_subscriptions where id = new.shared_subscription_id;
    select * into _new from shared_subscription_partners where shared_subscription_id = _s.id and user_id is distinct from _s.user_id and lower(email) = lower(new.to_email) order by created_at desc limit 1;
    select value into _mine from shared_subscription_partners where shared_subscription_id = _s.id and user_id = _s.user_id limit 1;
    select sum(1 + cardinality(covers)) into _people from shared_subscription_partners where shared_subscription_id = _s.id;
    insert into join_emails (key, user_id, kind, data) values ('share:' || new.id, new.from_user_id, 'share',
      jsonb_build_object('who', _new.name, 'name', _s.name, 'people', _people, 'mine', _mine, 'theirs', _new.value, 'custom', _s.split_mode = 'custom' and coalesce(_new.value, 0) = 0))
    on conflict (key) do nothing;
  else
    select full_name into _who from profiles where id = new.partner_id;
    insert into join_emails (key, user_id, kind, data) values ('couple:' || new.id || ':' || new.partner_id, new.owner_id, 'couple', jsonb_build_object('who', _who))
    on conflict (key) do nothing;
  end if;
  return null;
exception when others then
  -- Um aviso que falha nunca impede a pessoa de entrar.
  raise warning 'join_emails: %', sqlerrm;
  return null;
end $$;
notify pgrst, 'reload schema';
