-- +Share invites: fix "permission denied for table users" and make accepting work for the invitee.
-- Old policies read auth.users (not granted to authenticated). Use the JWT email instead.

drop policy if exists "Users can view invites sent to their email" on public.invites;
create policy "Users can view invites sent to their email" on public.invites
  for select using (to_email = (auth.jwt() ->> 'email'));

drop policy if exists "Users can update invites they received" on public.invites;
create policy "Users can update invites they received" on public.invites
  for update using (to_email = (auth.jwt() ->> 'email'));

-- Public preview of an invite by token (link holders only see this summary).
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
    'inviter_name', coalesce(inviter, 'Alguém'),
    'partners_count', n,
    'is_partner', exists (
      select 1 from public.shared_subscription_partners
      where shared_subscription_id = sub.id and user_id = auth.uid()
    ),
    'is_owner', sub.user_id = auth.uid()
  );
end;
$$;

-- Accept an invite: validates the token, adds the caller as partner and splits the value.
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
  share := round(sub.total_value / (n + 1), 2);

  update public.shared_subscription_partners
    set value = share, updated_at = now()
    where shared_subscription_id = sub.id;

  insert into public.shared_subscription_partners
    (shared_subscription_id, user_id, name, email, value, status)
  values (sub.id, uid, my_name, coalesce(my_email, ''), share, 'active');

  update public.invites
    set status = 'accepted', to_email = my_email, accepted_at = now(), updated_at = now()
    where id = inv.id;

  return json_build_object('result', 'accepted', 'value', share, 'name', sub.name);
end;
$$;

revoke all on function public.get_share_invite(text) from public;
revoke all on function public.accept_share_invite(text) from public;
grant execute on function public.get_share_invite(text) to anon, authenticated;
grant execute on function public.accept_share_invite(text) to authenticated;
