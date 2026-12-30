-- Avisos do celular fora do +Couple e avisos criados no painel. A função app-alerts manda.
alter table public.user_notification_preferences add column alert_goals jsonb not null default '{}' check (pg_column_size(alert_goals) <= 1000);
alter table public.web_purchases add column arrives_on date;

create table public.user_news (
  id bigint generated always as identity primary key,
  key text not null check (char_length(key) <= 200),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null,
  data jsonb not null default '{}',
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  unique (user_id, key)
);
create index user_news_waiting on public.user_news (created_at) where sent_at is null;
alter table public.user_news enable row level security;
revoke all on public.user_news from anon, authenticated;
grant all on public.user_news to service_role;

-- Último valor visto, para saber quando é recorde ou quando o combustível baixou.
create table public.alert_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  record numeric not null default 0,
  fuel numeric
);
alter table public.alert_state enable row level security;
revoke all on public.alert_state from anon, authenticated;
grant all on public.alert_state to service_role;

-- "Já paguei a minha parte" nas assinaturas divididas.
create table public.shared_payments (
  shared_subscription_id uuid not null references public.shared_subscriptions(id) on delete cascade,
  partner_id uuid not null references public.shared_subscription_partners(id) on delete cascade,
  month date not null,
  paid_at timestamptz not null default now(),
  primary key (partner_id, month)
);
create index shared_payments_sub on public.shared_payments (shared_subscription_id);
alter table public.shared_payments enable row level security;
revoke all on public.shared_payments from anon, authenticated;
grant select, insert, delete on public.shared_payments to authenticated;
grant all on public.shared_payments to service_role;
-- O dono marca qualquer pessoa do grupo; cada um marca só a si.
create function private.shared_payment_mine(_sub uuid, _partner uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from shared_subscription_partners p join shared_subscriptions s on s.id = p.shared_subscription_id
    where p.id = _partner and s.id = _sub and (s.user_id = auth.uid() or p.user_id = auth.uid()))
$$;
revoke all on function private.shared_payment_mine(uuid, uuid) from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.shared_payment_mine(uuid, uuid) to authenticated;
create policy shared_payments_read on public.shared_payments for select to authenticated using (
  exists (select 1 from public.shared_subscriptions s where s.id = shared_subscription_id and s.user_id = (select auth.uid()))
  or public.is_subscription_partner(shared_subscription_id, (select auth.uid())));
create policy shared_payments_add on public.shared_payments for insert to authenticated with check (private.shared_payment_mine(shared_subscription_id, partner_id));
create policy shared_payments_drop on public.shared_payments for delete to authenticated using (private.shared_payment_mine(shared_subscription_id, partner_id));

create function private.user_tell(_to uuid, _kind text, _key text, _data jsonb default '{}') returns void
language sql security definer set search_path = public as $$
  insert into user_news (user_id, kind, key, data)
  select _to, _kind, _key, _data where _to is not null and exists (select 1 from push_devices where user_id = _to)
  on conflict (user_id, key) do nothing
$$;
revoke all on function private.user_tell(uuid, text, text, jsonb) from public, anon, authenticated;

create function private.user_news_from_row() returns trigger language plpgsql security definer set search_path = public as $$
declare _s shared_subscriptions; _p shared_subscription_partners; _to uuid; _who text; _goal numeric; _total numeric; _day date;
begin
  if tg_table_name = 'invites' then
    select * into _s from shared_subscriptions where id = new.shared_subscription_id;
    if tg_op = 'INSERT' then
      select id into _to from profiles where lower(email) = lower(new.to_email) limit 1;
      select split_part(full_name, ' ', 1) into _who from profiles where id = new.from_user_id;
      if _to is distinct from new.from_user_id then
        perform private.user_tell(_to, 'sh_invite', 'invite:' || new.id, jsonb_build_object('name', _s.name, 'who', _who, 'path', '/share/invite/' || new.shared_subscription_id));
      end if;
    elsif new.status = 'accepted' and old.status is distinct from 'accepted' then
      select split_part(full_name, ' ', 1) into _who from profiles where lower(email) = lower(new.to_email) limit 1;
      perform private.user_tell(new.from_user_id, 'sh_joined', 'joined:' || new.id, jsonb_build_object('name', _s.name, 'who', coalesce(_who, new.to_email)));
    end if;
  elsif tg_table_name = 'shared_subscriptions' then
    if new.total_value is distinct from old.total_value then
      for _to in select user_id from shared_subscription_partners where shared_subscription_id = new.id and user_id is not null and user_id <> new.user_id loop
        perform private.user_tell(_to, 'sh_price', 'price:' || new.id || ':' || new.total_value || ':' || current_date, jsonb_build_object('name', new.name, 'from', old.total_value, 'to', new.total_value));
      end loop;
    end if;
  elsif tg_table_name = 'shared_subscription_partners' then
    select * into _s from shared_subscriptions where id = old.shared_subscription_id;
    if _s.id is not null then
      for _to in select u from (select _s.user_id as u union select user_id from shared_subscription_partners where shared_subscription_id = _s.id) x where u is not null and u is distinct from old.user_id and u is distinct from auth.uid() loop
        perform private.user_tell(_to, 'sh_left', 'left:' || old.id, jsonb_build_object('name', _s.name, 'who', split_part(old.name, ' ', 1), 'owner', _to = _s.user_id));
      end loop;
    end if;
  elsif tg_table_name = 'shared_payments' then
    select * into _s from shared_subscriptions where id = new.shared_subscription_id;
    select * into _p from shared_subscription_partners where id = new.partner_id;
    if _p.user_id = auth.uid() and _p.user_id is distinct from _s.user_id then
      perform private.user_tell(_s.user_id, 'sh_paid', 'paid:' || new.partner_id || ':' || new.month, jsonb_build_object('name', _s.name, 'who', split_part(_p.name, ' ', 1)));
    end if;
    if not exists (select 1 from shared_subscription_partners p where p.shared_subscription_id = _s.id and p.user_id is distinct from _s.user_id and p.status = 'active'
      and not exists (select 1 from shared_payments m where m.partner_id = p.id and m.month = new.month)) then
      perform private.user_tell(_s.user_id, 'sh_all', 'all:' || _s.id || ':' || new.month, jsonb_build_object('name', _s.name));
    end if;
  elsif tg_table_name = 'price_targets' then
    if old.triggered_at is null and new.triggered_at is not null then
      perform private.user_tell(new.user_id, 'in_target', 'target:' || new.id || ':' || new.triggered_at, jsonb_build_object('name', new.symbol, 'price', new.target_price));
    end if;
  elsif tg_table_name = 'driver_earnings' then
    select work_date into _day from driver_days where id = new.day_id;
    if _day >= (now() at time zone 'America/Sao_Paulo')::date - 1 then
      select nullif(alert_goals ->> 'driver_day', '')::numeric into _goal from user_notification_preferences where user_id = new.user_id and push_driver;
      if _goal > 0 then
        select coalesce(sum(amount), 0) into _total from driver_earnings where day_id = new.day_id;
        if _total >= _goal * 0.8 then
          perform private.user_tell(new.user_id, 'dr_goal', 'goal:' || _day || case when _total >= _goal then ':hit' else ':near' end, jsonb_build_object('total', _total, 'goal', _goal));
        end if;
      end if;
    end if;
  elsif tg_table_name = 'push_devices' then
    -- Celular com sessão nova, em uma conta que já tinha outro.
    if new.session_id is not null and exists (select 1 from push_devices where user_id = new.user_id and token <> new.token and session_id is distinct from new.session_id) then
      perform private.user_tell(new.user_id, 'ac_login', 'login:' || new.session_id, jsonb_build_object('token', new.token));
    end if;
  elsif tg_table_name = 'user_subscriptions' then
    if new.status in ('past_due', 'unpaid') and old.status is distinct from new.status then
      perform private.user_tell(new.user_id, 'ac_plan', 'plan:' || current_date);
    end if;
  elsif tg_table_name = 'changelog' then
    if new.is_published and new.show_modal and coalesce(new.published_at, now()) <= now() + interval '1 minute' and coalesce(new.audience, 'all') = 'all' then
      insert into user_news (user_id, kind, key, data)
      select distinct user_id, 'ac_news', 'news:' || new.id, jsonb_build_object('name', new.title, 'name_en', new.title_en) from push_devices
      on conflict (user_id, key) do nothing;
    end if;
  end if;
  return null;
exception when others then
  -- Um aviso que falha nunca impede a pessoa de salvar.
  raise warning 'user_news: %', sqlerrm;
  return null;
end $$;
revoke all on function private.user_news_from_row() from public, anon, authenticated;
create trigger user_news_invites after insert or update of status on public.invites for each row execute function private.user_news_from_row();
create trigger user_news_share after update of total_value on public.shared_subscriptions for each row execute function private.user_news_from_row();
create trigger user_news_left after delete on public.shared_subscription_partners for each row execute function private.user_news_from_row();
create trigger user_news_paid after insert on public.shared_payments for each row execute function private.user_news_from_row();
create trigger user_news_target after update of triggered_at on public.price_targets for each row execute function private.user_news_from_row();
create trigger user_news_goal after insert on public.driver_earnings for each row execute function private.user_news_from_row();
create trigger user_news_login after insert on public.push_devices for each row execute function private.user_news_from_row();
create trigger user_news_plan after update of status on public.user_subscriptions for each row execute function private.user_news_from_row();
create trigger user_news_release after insert or update of is_published on public.changelog for each row execute function private.user_news_from_row();

-- Avisos escritos no painel, na hora ou agendados.
create table public.push_campaigns (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 80),
  body text not null check (char_length(body) between 1 and 240),
  title_en text check (char_length(title_en) <= 80),
  body_en text check (char_length(body_en) <= 240),
  path text not null default '/dashboard' check (path ~ '^/[A-Za-z0-9/?=&_-]{0,120}$'),
  audience text not null default 'all' check (audience in ('all', 'premium', 'free', 'couple', 'driver', 'me', 'email')),
  email text,
  send_at timestamptz not null default now(),
  sent_at timestamptz,
  sent_count int,
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.push_campaigns enable row level security;
revoke all on public.push_campaigns from anon, authenticated;
grant select, insert, delete on public.push_campaigns to authenticated;
grant all on public.push_campaigns to service_role;
create function private.push_admin() returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() = '0aa7f072-7169-48f3-9389-170100fb2418' or public.has_role(auth.uid(), 'admin')
$$;
revoke all on function private.push_admin() from public, anon;
grant execute on function private.push_admin() to authenticated;
create policy push_campaigns_read on public.push_campaigns for select to authenticated using (private.push_admin());
create policy push_campaigns_add on public.push_campaigns for insert to authenticated with check (private.push_admin() and created_by = (select auth.uid()) and sent_at is null);
create policy push_campaigns_drop on public.push_campaigns for delete to authenticated using (private.push_admin() and sent_at is null);

-- Pega o que está pronto e já marca. De 22h às 7h só o aviso de login sai na hora.
create function public.claim_user_news() returns setof public.user_news language sql security definer set search_path = public as $$
  update public.user_news set sent_at = now()
  where id in (select id from public.user_news where sent_at is null
    and (kind = 'ac_login' or extract(hour from now() at time zone 'America/Sao_Paulo') between 7 and 21) for update skip locked)
  returning *
$$;
create function public.claim_push_campaigns() returns setof public.push_campaigns language sql security definer set search_path = public as $$
  update public.push_campaigns set sent_at = now()
  where id in (select id from public.push_campaigns where sent_at is null and send_at <= now() for update skip locked)
  returning *
$$;
revoke all on function public.claim_user_news(), public.claim_push_campaigns() from public, anon, authenticated;
grant execute on function public.claim_user_news(), public.claim_push_campaigns() to service_role;

create function private.run_app_alerts(_query text) returns void language sql security definer set search_path = public as $$
  select net.http_post(
    url := 'https://odiyieecbvospaqmbyjf.supabase.co/functions/v1/app-alerts' || _query,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select value from private.app_secrets where key = 'cron_secret')),
    body := '{}'::jsonb, timeout_milliseconds := 30000)
$$;
revoke all on function private.run_app_alerts(text) from public, anon, authenticated;
select cron.schedule('app-alerts', '* * * * *', $$
  select private.run_app_alerts('') where exists (select 1 from public.push_campaigns where sent_at is null and send_at <= now())
    or exists (select 1 from public.user_news where sent_at is null and (kind = 'ac_login' or extract(hour from now() at time zone 'America/Sao_Paulo') between 7 and 21));
$$);
-- Horários de Brasília: 8h, 10h15 e 17h15 (dias úteis) e 21h.
select cron.schedule('app-alerts-morning', '0 11 * * *', $$select private.run_app_alerts('?slot=morning')$$);
select cron.schedule('app-alerts-open', '15 13 * * 1-5', $$select private.run_app_alerts('?slot=open')$$);
select cron.schedule('app-alerts-close', '15 20 * * 1-5', $$select private.run_app_alerts('?slot=close')$$);
select cron.schedule('app-alerts-evening', '0 0 * * *', $$select private.run_app_alerts('?slot=evening')$$);
notify pgrst, 'reload schema';
