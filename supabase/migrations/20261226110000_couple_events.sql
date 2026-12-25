-- Calendário do Couple: compromissos dos dois ou de um só. Os dois veem e mexem em tudo.
create table if not exists public.couple_events (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  created_by uuid references auth.users(id) on delete set null,
  member_id uuid references auth.users(id) on delete cascade,  -- vazio = os dois
  title text not null check (char_length(btrim(title)) between 1 and 80),
  starts_on date not null,
  ends_on date,                                                -- último dia, quando dura mais de um
  at_time time,
  repeats text not null default 'none' check (repeats in ('none', 'weekly', 'monthly', 'yearly')),
  place text check (char_length(place) <= 120),
  note text check (char_length(note) <= 300),
  remind smallint default 1 check (remind in (0, 1, 7)),       -- e-mail quantos dias antes; vazio = sem e-mail
  created_at timestamptz not null default now(),
  check (ends_on is null or (repeats = 'none' and ends_on > starts_on and ends_on <= starts_on + 365))
);
create index if not exists couple_events_couple_idx on public.couple_events (couple_id, starts_on);
revoke all on public.couple_events from anon, authenticated;
grant select, insert, update, delete on public.couple_events to authenticated;
grant all on public.couple_events to service_role;
alter table public.couple_events enable row level security;
drop policy if exists "couple_events_members" on public.couple_events;
create policy "couple_events_members" on public.couple_events for all to authenticated
  using (public.is_couple_member(couple_id, auth.uid()))
  with check (public.is_couple_member(couple_id, auth.uid()) and (member_id is null or public.is_couple_member(couple_id, member_id))
    and (created_by is null or public.is_couple_member(couple_id, created_by)));

-- O que já foi avisado, para ninguém receber o mesmo e-mail duas vezes. Só a função couple-reminders usa.
create table if not exists public.couple_reminders_sent (
  user_id uuid not null references auth.users(id) on delete cascade,
  key text not null check (char_length(key) <= 120),           -- o quê, em que dia cai e qual aviso
  occurs_on date not null,
  sent_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.couple_reminders_sent enable row level security;
revoke all on public.couple_reminders_sent from anon, authenticated;
grant all on public.couple_reminders_sent to service_role;

-- Quem sai do espaço leva também os compromissos que eram só seus.
create or replace function public.leave_couple(_couple_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.couples set partner_id = null, status = 'pending', updated_at = now()
  where id = _couple_id and partner_id = auth.uid();
  if not found then raise exception 'Você não faz parte deste espaço'; end if;
  delete from public.couple_wishes where couple_id = _couple_id and member_id = auth.uid();
  delete from public.couple_gift_plans where couple_id = _couple_id and giver_id = auth.uid();
  delete from public.couple_place_votes where couple_id = _couple_id and member_id = auth.uid();
  delete from public.couple_dates where couple_id = _couple_id and member_id = auth.uid();
  delete from public.couple_events where couple_id = _couple_id and member_id = auth.uid();
end $$;
revoke all on function public.leave_couple(uuid) from public, anon;
grant execute on function public.leave_couple(uuid) to authenticated;

-- Avisos por e-mail: todo dia às 08:00 de Brasília (11:00 UTC).
select cron.unschedule('couple-reminders') where exists (select 1 from cron.job where jobname = 'couple-reminders');
select cron.schedule(
  'couple-reminders',
  '0 11 * * *',
  $$
  select net.http_post(
    url := 'https://odiyieecbvospaqmbyjf.supabase.co/functions/v1/couple-reminders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select value from private.app_secrets where key = 'cron_secret')
    ),
    body := '{}'::jsonb
  );
  $$
);
