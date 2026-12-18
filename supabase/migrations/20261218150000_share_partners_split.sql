-- +Share: participantes veem a divisão inteira, fotos de perfil e modo de divisão (igual/personalizado).

-- 1) Quem participa vê todos os participantes da mesma assinatura (antes via só a própria linha).
drop policy if exists "Partners can view co-partners" on public.shared_subscription_partners;
create policy "Partners can view co-partners" on public.shared_subscription_partners
  for select using (public.is_subscription_partner(shared_subscription_id, auth.uid()));

-- 2) Modo de divisão: 'equal' redivide a cada entrada; 'custom' mantém os valores que o dono definiu.
alter table public.shared_subscriptions
  add column if not exists split_mode text not null default 'equal';
alter table public.shared_subscriptions
  drop constraint if exists shared_subscriptions_split_mode_check;
alter table public.shared_subscriptions
  add constraint shared_subscriptions_split_mode_check check (split_mode in ('equal', 'custom'));

-- 3) Nome e foto dos participantes, só para quem é dono ou participante da assinatura.
create or replace function public.get_share_partner_profiles(p_sub_ids uuid[])
returns table (user_id uuid, full_name text, avatar_url text)
language sql
stable
security definer
set search_path = public
as $$
  select distinct p.id, p.full_name, p.avatar_url
  from public.shared_subscription_partners sp
  join public.profiles p on p.id = sp.user_id
  join public.shared_subscriptions s on s.id = sp.shared_subscription_id
  where sp.shared_subscription_id = any (p_sub_ids)
    and (s.user_id = auth.uid() or public.is_subscription_partner(s.id, auth.uid()));
$$;

revoke all on function public.get_share_partner_profiles(uuid[]) from public;
grant execute on function public.get_share_partner_profiles(uuid[]) to authenticated;

-- 4) Resumo do convite informa o modo de divisão.
create or replace function public.get_share_invite(p_token text)
returns json
language plpgsql
stable
security definer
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

  select count(*) into n from public.shared_subscription_partners
    where shared_subscription_id = sub.id;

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

-- 5) Aceite respeita o modo de divisão: no personalizado, quem entra começa com R$ 0 e o dono ajusta.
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
  my_email text := auth.jwt() ->> 'email';
  my_name text;
  n int;
  share numeric;
begin
  if uid is null then
    raise exception 'Faça login para aceitar o convite';
  end if;

  select * into inv from public.invites where token = p_token for update;
  if not found then
    raise exception 'Convite não encontrado';
  end if;

  select * into sub from public.shared_subscriptions where id = inv.shared_subscription_id;
  if not found then
    raise exception 'Assinatura não encontrada';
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

  select count(*) into n from public.shared_subscription_partners
    where shared_subscription_id = sub.id;
  share := case when sub.split_mode = 'custom' then 0
                else trunc(sub.total_value / (n + 1), 2) end;

  insert into public.shared_subscription_partners
    (shared_subscription_id, user_id, name, email, value, status)
  values (sub.id, uid, my_name, coalesce(my_email, ''), share, 'active');

  if sub.split_mode <> 'custom' then
    -- todos pagam a mesma parte; os centavos que sobram ficam com o dono, para a soma fechar
    update public.shared_subscription_partners
      set value = case when user_id = sub.user_id then sub.total_value - share * n else share end,
          updated_at = now()
      where shared_subscription_id = sub.id;
  end if;

  update public.invites
    set status = 'accepted', to_email = my_email, accepted_at = now(), updated_at = now()
    where id = inv.id;

  return json_build_object('result', 'accepted', 'value', share, 'name', sub.name, 'split_mode', sub.split_mode);
end;
$$;
