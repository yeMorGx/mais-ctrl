-- Links de +Premium: o admin cria, a pessoa abre o link, entra e recebe +Premium por N dias.
-- Cada link vale para 1 pessoa. Não é pagamento: não conta para o ano grátis do lançamento.

create table if not exists public.premium_links (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  label text not null default '',
  days integer not null check (days between 1 and 3650),
  expires_at timestamptz,                      -- validade do link (vazio = não vence)
  active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  redeemed_by uuid references auth.users(id) on delete set null,
  redeemed_at timestamptz
);

alter table public.premium_links enable row level security;
revoke all on public.premium_links from anon, authenticated;
grant select, update on public.premium_links to authenticated;
grant all on public.premium_links to service_role;

-- Só admin lê e desativa. Criar e resgatar passam pelas funções abaixo.
drop policy if exists "premium_links_admin_read" on public.premium_links;
create policy "premium_links_admin_read" on public.premium_links for select to authenticated
  using (public.has_role(auth.uid(), 'admin'));
drop policy if exists "premium_links_admin_update" on public.premium_links;
create policy "premium_links_admin_update" on public.premium_links for update to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- Cria um link com código aleatório. Só admin.
create or replace function public.create_premium_link(p_label text, p_days integer, p_expires_at timestamptz default null)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_code text;
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin') then
    raise exception 'Apenas admin pode criar links' using errcode = '42501';
  end if;
  if p_days is null or p_days < 1 or p_days > 3650 then
    raise exception 'Dias inválidos' using errcode = '22023';
  end if;
  v_code := translate(rtrim(encode(gen_random_bytes(12), 'base64'), '='), '+/', '-_');
  insert into public.premium_links (code, label, days, expires_at, created_by)
  values (v_code, coalesce(left(trim(p_label), 80), ''), p_days, p_expires_at, auth.uid());
  return jsonb_build_object('code', v_code);
end;
$$;
revoke all on function public.create_premium_link(text, integer, timestamptz) from public, anon;
grant execute on function public.create_premium_link(text, integer, timestamptz) to authenticated;

-- Dados públicos de um link (para a página e a prévia). Não revela quem usou.
create or replace function public.get_premium_link(p_code text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  l public.premium_links;
begin
  select * into l from public.premium_links where code = p_code;
  if not found then
    return jsonb_build_object('status', 'invalid');
  end if;
  if not l.active then
    return jsonb_build_object('status', 'disabled');
  end if;
  if l.redeemed_at is not null then
    return jsonb_build_object('status', 'used');
  end if;
  if l.expires_at is not null and l.expires_at < now() then
    return jsonb_build_object('status', 'expired');
  end if;
  return jsonb_build_object('status', 'valid', 'days', l.days);
end;
$$;
revoke all on function public.get_premium_link(text) from public;
grant execute on function public.get_premium_link(text) to anon, authenticated;

-- Resgata o link para a conta de quem está logado: +Premium por N dias, sem Stripe.
create or replace function public.redeem_premium_link(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  l public.premium_links;
  s public.user_subscriptions;
  v_end timestamptz;
begin
  if v_uid is null then
    raise exception 'Entre na sua conta para resgatar' using errcode = '42501';
  end if;

  select * into l from public.premium_links where code = p_code for update;
  if not found then return jsonb_build_object('status', 'invalid'); end if;
  if not l.active then return jsonb_build_object('status', 'disabled'); end if;
  if l.redeemed_at is not null then return jsonb_build_object('status', 'used'); end if;
  if l.expires_at is not null and l.expires_at < now() then return jsonb_build_object('status', 'expired'); end if;

  v_end := now() + make_interval(days => l.days);

  select * into s from public.user_subscriptions where user_id = v_uid;
  if found then
    -- quem já paga (Stripe), é vitalício ou já tem Premium por mais tempo não precisa do link
    if s.plan::text = 'lifetime' and s.status = 'active' then
      return jsonb_build_object('status', 'already_premium');
    end if;
    if s.stripe_subscription_id is not null and s.status in ('active', 'trialing') then
      return jsonb_build_object('status', 'already_premium');
    end if;
    if s.plan::text = 'premium' and s.status in ('active', 'trialing')
       and (s.current_period_end is null or s.current_period_end >= v_end) then
      return jsonb_build_object('status', 'already_premium');
    end if;
    update public.user_subscriptions
       set plan = 'premium', status = 'active', stripe_subscription_id = null,
           current_period_start = now(), current_period_end = v_end, updated_at = now()
     where user_id = v_uid;
  else
    insert into public.user_subscriptions (user_id, plan, status, current_period_start, current_period_end)
    values (v_uid, 'premium', 'active', now(), v_end);
  end if;

  update public.premium_links set redeemed_by = v_uid, redeemed_at = now() where id = l.id;
  return jsonb_build_object('status', 'ok', 'days', l.days, 'ends_at', v_end);
end;
$$;
revoke all on function public.redeem_premium_link(text) from public, anon;
grant execute on function public.redeem_premium_link(text) to authenticated;
