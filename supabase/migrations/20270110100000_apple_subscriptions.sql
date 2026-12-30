-- Assinatura comprada na App Store.
-- Só a função apple-subscription grava aqui, depois de conferir a assinatura da Apple.

create table if not exists public.apple_subscriptions (
  original_transaction_id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text not null,
  plan text not null check (plan in ('basic', 'premium')),
  is_trial boolean not null default false,
  auto_renew boolean not null default true,
  environment text not null check (environment in ('Production', 'Sandbox')),
  started_at timestamptz not null,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  signed_at timestamptz not null,   -- quando a Apple assinou: aviso atrasado não apaga um mais novo
  updated_at timestamptz not null default now()
);
create index if not exists apple_subscriptions_user_idx on public.apple_subscriptions (user_id);
alter table public.apple_subscriptions enable row level security;
revoke all on public.apple_subscriptions from anon, authenticated;
grant select on public.apple_subscriptions to authenticated;
drop policy if exists apple_subscriptions_own_read on public.apple_subscriptions;
create policy apple_subscriptions_own_read on public.apple_subscriptions for select to authenticated using (user_id = (select auth.uid()));

-- Liga o plano da conta à compra da Apple. Vazio quando o plano veio do Stripe ou da equipe.
alter table public.user_subscriptions add column if not exists apple_original_id text;

-- Passa para o plano da conta o que está em apple_subscriptions.
create or replace function private.sync_apple_plan(_original text) returns void
language plpgsql security definer set search_path = '' as $$
declare a public.apple_subscriptions; cur public.user_subscriptions; live boolean;
begin
  select * into a from public.apple_subscriptions where original_transaction_id = _original;
  if not found then return; end if;
  insert into public.user_subscriptions (user_id, plan, status) values (a.user_id, 'free', 'active') on conflict (user_id) do nothing;
  select * into cur from public.user_subscriptions where user_id = a.user_id for update;
  live := a.revoked_at is null and a.expires_at > now();
  if live then
    -- Vitalício, pagamento pelo site e Premium dado pela equipe por mais tempo valem mais que a compra da Apple.
    if cur.apple_original_id is null and cur.status in ('active', 'trialing', 'canceled') and (
      cur.plan::text = 'lifetime'
      or (cur.stripe_subscription_id is not null and cur.current_period_end > now())
      or (cur.stripe_subscription_id is null and cur.plan::text = 'premium' and cur.status <> 'canceled' and (cur.current_period_end is null or cur.current_period_end > a.expires_at))
    ) then return; end if;
    update public.user_subscriptions set
      plan = a.plan::public.subscription_plan, status = case when a.auto_renew then 'active' else 'canceled' end,
      current_period_start = a.started_at, current_period_end = a.expires_at, apple_original_id = _original, stripe_subscription_id = null
    where user_id = a.user_id;
  elsif cur.apple_original_id = _original then
    update public.user_subscriptions set plan = 'free', status = 'active', current_period_start = null, current_period_end = null, apple_original_id = null
    where user_id = a.user_id;
  end if;
end $$;

-- _user: quem está no app, ou nulo quando é aviso da Apple. _token: a conta que comprou, gravada pela Apple na compra.
create or replace function public.apply_apple_subscription(
  _user uuid, _token uuid, _original text, _product text, _plan text, _trial boolean, _environment text, _auto_renew boolean,
  _started_at timestamptz, _expires_at timestamptz, _revoked_at timestamptz, _signed_at timestamptz
) returns text language plpgsql security definer set search_path = '' as $$
declare old public.apple_subscriptions; owner uuid; renews boolean;
begin
  -- Uma compra por vez: o app e a Apple costumam avisar juntos.
  perform pg_advisory_xact_lock(hashtextextended(_original, 0));
  select * into old from public.apple_subscriptions where original_transaction_id = _original;
  owner := old.user_id;
  if owner is null and _token is not null then select id into owner from auth.users where id = _token; end if;
  if _user is not null and owner is not null and owner <> _user then return 'other_account'; end if;
  owner := coalesce(owner, _user);
  if owner is null then return 'unknown'; end if;
  if old.signed_at > _signed_at then perform private.sync_apple_plan(_original); return 'stale'; end if;
  -- A compra sozinha não diz se foi cancelada: no mesmo período, vale o que já se sabia.
  renews := coalesce(_auto_renew, case when old.expires_at = _expires_at then old.auto_renew end, true);
  insert into public.apple_subscriptions as s (original_transaction_id, user_id, product_id, plan, is_trial, auto_renew, environment, started_at, expires_at, revoked_at, signed_at)
  values (_original, owner, _product, _plan, _trial, renews, _environment, _started_at, _expires_at, _revoked_at, _signed_at)
  on conflict (original_transaction_id) do update set product_id = excluded.product_id, plan = excluded.plan, is_trial = excluded.is_trial, auto_renew = excluded.auto_renew, environment = excluded.environment,
    started_at = excluded.started_at, expires_at = excluded.expires_at, revoked_at = excluded.revoked_at, signed_at = excluded.signed_at, updated_at = now();
  perform private.sync_apple_plan(_original);
  return 'ok';
end $$;
revoke all on function private.sync_apple_plan(text) from public, anon, authenticated;
revoke all on function public.apply_apple_subscription(uuid, uuid, text, text, text, boolean, text, boolean, timestamptz, timestamptz, timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.apply_apple_subscription(uuid, uuid, text, text, text, boolean, text, boolean, timestamptz, timestamptz, timestamptz, timestamptz) to service_role;

-- Reserva para quando o aviso de vencimento da Apple não chega: 1 dia de folga e o plano volta ao Free.
create or replace function private.expire_apple_plans() returns void
language sql security definer set search_path = '' as $$
  select private.sync_apple_plan(a.original_transaction_id)
  from public.user_subscriptions u join public.apple_subscriptions a on a.original_transaction_id = u.apple_original_id
  where a.expires_at < now() - interval '1 day' or a.revoked_at is not null;
$$;
revoke all on function private.expire_apple_plans() from public, anon, authenticated;
select cron.schedule('expire-apple-plans', '20 6 * * *', $$select private.expire_apple_plans()$$);
