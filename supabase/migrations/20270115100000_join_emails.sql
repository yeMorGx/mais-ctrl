-- E-mail para quem convidou, quando a pessoa entra no +Share ou no +Couple. O push já existia; o e-mail sai mesmo sem celular cadastrado.
create table public.join_emails (
  id bigint generated always as identity primary key,
  key text not null unique check (char_length(key) <= 200),
  user_id uuid not null references auth.users(id) on delete cascade, -- quem convidou
  kind text not null check (kind in ('share', 'couple')),
  data jsonb not null default '{}',
  created_at timestamptz not null default now(),
  claimed_at timestamptz,
  tries smallint not null default 0,
  sent_at timestamptz
);
create index join_emails_waiting on public.join_emails (created_at) where sent_at is null;
create index join_emails_user on public.join_emails (user_id);
alter table public.join_emails enable row level security;
revoke all on public.join_emails from anon, authenticated;
grant all on public.join_emails to service_role;

create function private.join_email_from_row() returns trigger language plpgsql security definer set search_path = public as $$
declare _s shared_subscriptions; _new shared_subscription_partners; _who text; _mine numeric; _people int;
begin
  if tg_table_name = 'invites' then
    select * into _s from shared_subscriptions where id = new.shared_subscription_id;
    select * into _new from shared_subscription_partners where shared_subscription_id = _s.id and user_id is distinct from _s.user_id and lower(email) = lower(new.to_email) order by created_at desc limit 1;
    select value into _mine from shared_subscription_partners where shared_subscription_id = _s.id and user_id = _s.user_id limit 1;
    select count(*) into _people from shared_subscription_partners where shared_subscription_id = _s.id;
    insert into join_emails (key, user_id, kind, data) values ('share:' || new.id, new.from_user_id, 'share',
      jsonb_build_object('who', _new.name, 'name', _s.name, 'people', _people, 'mine', _mine, 'theirs', _new.value, 'custom', _s.split_mode = 'custom'))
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
revoke all on function private.join_email_from_row() from public, anon, authenticated;
create trigger join_email_share after update of status on public.invites for each row
  when (new.status = 'accepted' and old.status is distinct from 'accepted') execute function private.join_email_from_row();
create trigger join_email_couple after update of partner_id, status on public.couples for each row
  when (new.status = 'active' and new.partner_id is not null and new.partner_id is distinct from old.partner_id) execute function private.join_email_from_row();

create function private.join_emails_ready() returns setof bigint language sql stable security definer set search_path = public as $$
  select id from join_emails where sent_at is null and tries < 5 and (claimed_at is null or claimed_at < now() - interval '10 minutes')
$$;
revoke all on function private.join_emails_ready() from public, anon, authenticated;
create function public.claim_join_emails() returns setof public.join_emails language sql security definer set search_path = public as $$
  update join_emails set claimed_at = now(), tries = tries + 1
  where id in (select id from join_emails where id in (select private.join_emails_ready()) order by id limit 50 for update skip locked) returning *
$$;
revoke all on function public.claim_join_emails() from public, anon, authenticated;
grant execute on function public.claim_join_emails() to service_role;

create function private.call_alerts(_name text) returns void language sql security definer set search_path = public as $$
  select net.http_post(
    url := 'https://odiyieecbvospaqmbyjf.supabase.co/functions/v1/' || _name,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select value from private.app_secrets where key = 'cron_secret')),
    body := '{}'::jsonb, timeout_milliseconds := 30000)
$$;
revoke all on function private.call_alerts(text) from public, anon, authenticated;
-- O próprio aceite dispara o envio (o pedido sai quando a gravação termina). O agendador, a cada minuto, só pega o que sobrar.
create function private.join_now() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform private.call_alerts(tg_argv[0]);
  return null;
exception when others then
  raise warning 'join_now: %', sqlerrm;
  return null;
end $$;
revoke all on function private.join_now() from public, anon, authenticated;
create trigger join_emails_now after insert on public.join_emails for each row execute function private.join_now('join-emails');
create trigger user_news_now after insert on public.user_news for each row when (new.kind = 'sh_joined') execute function private.join_now('app-alerts');
create trigger couple_news_now after insert on public.couple_news for each row when (new.kind = 'joined') execute function private.join_now('couple-alerts');
select cron.schedule('join-emails', '* * * * *', $$select private.call_alerts('join-emails') where exists (select 1 from private.join_emails_ready())$$);

-- Entrou no +Share ou no +Couple: o push sai a qualquer hora. Os outros continuam esperando das 22h às 7h.
create or replace function private.user_news_ready() returns setof bigint language sql stable security definer set search_path = public as $$
  select id from user_news where sent_at is null and (kind in ('ac_login', 'sh_joined') or extract(hour from now() at time zone 'America/Sao_Paulo') between 7 and 21)
$$;
revoke all on function private.user_news_ready() from public, anon, authenticated;
create or replace function public.claim_user_news() returns setof public.user_news language sql security definer set search_path = public as $$
  update public.user_news set sent_at = now()
  where id in (select id from public.user_news where sent_at is null and id in (select private.user_news_ready()) for update skip locked) returning *
$$;
revoke all on function public.claim_user_news() from public, anon, authenticated;
grant execute on function public.claim_user_news() to service_role;
select cron.schedule('app-alerts', '* * * * *', $$
  select private.run_app_alerts('') where exists (select 1 from public.push_campaigns where sent_at is null and send_at <= now())
    or exists (select 1 from private.user_news_ready())
    or exists (select 1 from private.push_queue_ready());
$$);
create or replace function private.couple_news_ready() returns setof public.couple_news language sql stable security definer set search_path = public as $$
  select n.* from public.couple_news n where n.sent_at is null and (
    n.kind in ('arrive', 'left', 'battery', 'near', 'joined')
    or (extract(hour from now() at time zone 'America/Sao_Paulo') between 7 and 21 and (
      n.kind in ('hug', 'gift', 'step')
      or not exists (select 1 from public.couple_news m where m.user_id = n.user_id and m.kind = n.kind and m.sent_at is null and m.created_at > now() - interval '3 minutes')
    ))
  )
$$;
notify pgrst, 'reload schema';
