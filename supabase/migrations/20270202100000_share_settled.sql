-- +Share: quando todo mundo paga, a assinatura aparece como paga para todos da divisão (dono e participantes),
-- por push no app e por e-mail. Antes só o dono recebia o aviso "todo mundo pagou".

create function private.share_settled(_s shared_subscriptions, _month date) returns void language plpgsql security definer set search_path = public as $$
declare _u record;
begin
  for _u in
    select pr.id, pr.email, pr.full_name from profiles pr where pr.id in (
      select _s.user_id
      union
      select p.user_id from shared_subscription_partners p where p.shared_subscription_id = _s.id and p.user_id is not null and p.status = 'active')
  loop
    perform private.user_tell(_u.id, 'sh_all', 'all:' || _s.id || ':' || _month, jsonb_build_object('name', _s.name));
    if _u.email is not null then
      perform net.http_post(
        url := 'https://odiyieecbvospaqmbyjf.supabase.co/functions/v1/send-notification',
        headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select value from private.app_secrets where key = 'cron_secret')),
        body := jsonb_build_object(
          'type', 'share_settled',
          'email', _u.email,
          'name', split_part(coalesce(_u.full_name, ''), ' ', 1),
          'data', jsonb_build_object('subscriptionName', _s.name)));
    end if;
  end loop;
end $$;
revoke all on function private.share_settled(shared_subscriptions, date) from public, anon, authenticated;

create or replace function private.share_payment_news() returns trigger language plpgsql security definer set search_path = public as $$
declare _r shared_payments := coalesce(new, old); _s shared_subscriptions; _p shared_subscription_partners; _stamp text;
begin
  select * into _s from shared_subscriptions where id = _r.shared_subscription_id;
  select * into _p from shared_subscription_partners where id = _r.partner_id;
  if _s.id is null or _p.id is null then return null; end if;
  _stamp := _r.partner_id || ':' || _r.month || ':' || extract(epoch from _r.paid_at)::bigint;
  if tg_op = 'DELETE' then
    if old.confirmed_at is null and auth.uid() = _s.user_id then
      perform private.user_tell(_p.user_id, 'sh_no', 'no:' || _stamp, jsonb_build_object('name', _s.name));
    end if;
    return null;
  end if;
  if tg_op = 'INSERT' and new.confirmed_at is null then
    perform private.user_tell(_s.user_id, 'sh_paid', 'paid:' || _stamp, jsonb_build_object('name', _s.name, 'who', split_part(_p.name, ' ', 1), 'check', true));
  end if;
  if tg_op = 'UPDATE' and old.confirmed_at is null and new.confirmed_at is not null then
    perform private.user_tell(_p.user_id, 'sh_ok', 'ok:' || _stamp, jsonb_build_object('name', _s.name));
  end if;
  -- Todo mundo pagou: só na hora em que a última parte fica confirmada (não de novo a cada mudança).
  if new.confirmed_at is not null and (tg_op = 'INSERT' or old.confirmed_at is null)
    and not exists (select 1 from shared_subscription_partners p where p.shared_subscription_id = _s.id and p.user_id is distinct from _s.user_id and p.status = 'active'
      and not exists (select 1 from shared_payments m where m.partner_id = p.id and m.month = new.month and m.confirmed_at is not null)) then
    perform private.share_settled(_s, new.month);
  end if;
  return null;
exception when others then
  -- Um aviso que falha nunca impede a pessoa de salvar.
  raise warning 'share_payment_news: %', sqlerrm;
  return null;
end $$;
