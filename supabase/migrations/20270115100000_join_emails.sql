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

select cron.schedule('join-emails', '* * * * *', $$
  select net.http_post(
    url := 'https://odiyieecbvospaqmbyjf.supabase.co/functions/v1/join-emails',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select value from private.app_secrets where key = 'cron_secret')),
    body := '{}'::jsonb, timeout_milliseconds := 30000
  ) where exists (select 1 from private.join_emails_ready());
$$);
notify pgrst, 'reload schema';
