-- Notificação do app Android: em que celulares a pessoa está, e o que ela quer receber.
create table public.push_devices (
  token text primary key check (char_length(token) between 20 and 4096),
  user_id uuid not null references auth.users(id) on delete cascade,
  lang text not null default 'pt' check (lang in ('pt', 'en')),
  seen_at timestamptz not null default now()
);
create index push_devices_user on public.push_devices (user_id);
alter table public.push_devices enable row level security;
revoke all on public.push_devices from anon, authenticated;
grant all on public.push_devices to service_role;

-- O celular é de quem entrou por último: trocar de conta não deixa aviso da conta anterior chegar.
create function public.save_push_device(_token text, _lang text) returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'sem sessão'; end if;
  insert into public.push_devices (token, user_id, lang) values (_token, auth.uid(), case when _lang = 'en' then 'en' else 'pt' end)
  on conflict (token) do update set user_id = excluded.user_id, lang = excluded.lang, seen_at = now();
  -- Uma conta não acumula celulares sem fim.
  delete from public.push_devices where user_id = auth.uid() and token not in (select token from public.push_devices where user_id = auth.uid() order by seen_at desc limit 10);
end $$;
revoke all on function public.save_push_device(text, text) from public, anon;
grant execute on function public.save_push_device(text, text) to authenticated;

create function public.drop_push_device(_token text) returns void language sql security definer set search_path = public as $$
  delete from public.push_devices where token = _token and user_id = auth.uid()
$$;
revoke all on function public.drop_push_device(text) from public, anon;
grant execute on function public.drop_push_device(text) to authenticated;

alter table public.user_notification_preferences
  add column push_bills boolean not null default true,
  add column push_subscriptions boolean not null default true,
  add column push_couple boolean not null default true,
  add column push_driver boolean not null default false;

-- O que já foi avisado ao par, para tocar várias vezes não mandar vários avisos. Só a função couple-push usa.
create table public.push_sent (
  key text primary key check (char_length(key) <= 160),
  user_id uuid not null references auth.users(id) on delete cascade,
  sent_at timestamptz not null default now()
);
create index push_sent_user on public.push_sent (user_id);
alter table public.push_sent enable row level security;
revoke all on public.push_sent from anon, authenticated;
grant all on public.push_sent to service_role;
