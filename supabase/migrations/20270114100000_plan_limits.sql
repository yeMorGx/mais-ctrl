-- Limites por plano.
-- Ctrl AI: todo plano tem limite, em duas janelas que começam na primeira pergunta: 5 horas e 7 dias.
-- +Share: o Básico cria 1 divisão, o Premium quantas quiser. Quem é convidado continua entrando sem plano.

create schema if not exists private;

create or replace function private.plan_of(p_user uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select case when s.plan::text = 'basic' then 'basic' else 'premium' end
    from public.user_subscriptions s
    where s.user_id = p_user and (
      (s.plan::text = 'lifetime' and s.status::text = 'active')
      or (s.plan::text in ('premium', 'basic') and (s.status::text = 'active'
        or (s.status::text = 'canceled' and (s.current_period_end is null or s.current_period_end > now())))))
    order by (s.plan::text = 'basic') limit 1), 'free');
$$;

-- Os números ficam só aqui: para mudar um limite, troque nesta função.
create or replace function private.ai_limits(p_plan text, out per_window int, out per_week int)
language sql immutable set search_path = '' as $$
  select case p_plan when 'premium' then 40 when 'basic' then 10 else 3 end,
         case p_plan when 'premium' then 200 when 'basic' then 40 else 5 end;
$$;

create table if not exists public.ai_limits (
  user_id uuid primary key references auth.users (id) on delete cascade,
  window_start timestamptz not null default now(),
  window_used int not null default 0,
  week_start timestamptz not null default now(),
  week_used int not null default 0
);
alter table public.ai_limits enable row level security;
-- Sem política: ninguém lê nem escreve direto, só pelas funções abaixo.
revoke all on public.ai_limits from anon, authenticated;

create or replace function private.ai_state(p_user uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_plan text := private.plan_of(p_user);
  v_lim record;
  v public.ai_limits;
  v_win int := 0; v_week int := 0;
begin
  select * into v_lim from private.ai_limits(v_plan);
  select * into v from public.ai_limits where user_id = p_user;
  if found then
    if now() < v.window_start + interval '5 hours' then v_win := v.window_used; end if;
    if now() < v.week_start + interval '7 days' then v_week := v.week_used; end if;
  end if;
  return jsonb_build_object(
    'plan', v_plan,
    'used', v_win, 'limit', v_lim.per_window,
    'resets_at', case when v_win > 0 then v.window_start + interval '5 hours' end,
    'week_used', v_week, 'week_limit', v_lim.per_week,
    'week_resets_at', case when v_week > 0 then v.week_start + interval '7 days' end,
    'blocked', case when v_week >= v_lim.per_week then 'week' when v_win >= v_lim.per_window then 'window' end);
end $$;

-- Reserva uma pergunta antes de chamar a IA. "allowed" diz se passou. Só o servidor chama.
create or replace function public.take_ai_question(p_user uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_state jsonb;
begin
  insert into public.ai_limits (user_id) values (p_user) on conflict (user_id) do nothing;
  -- Trava a linha: duas perguntas ao mesmo tempo não passam juntas pela última vaga.
  perform 1 from public.ai_limits where user_id = p_user for update;
  v_state := private.ai_state(p_user);
  if v_state ->> 'blocked' is not null then return v_state || '{"allowed": false}'; end if;
  update public.ai_limits set
    window_start = case when (v_state ->> 'used')::int = 0 then now() else window_start end,
    window_used = (v_state ->> 'used')::int + 1,
    week_start = case when (v_state ->> 'week_used')::int = 0 then now() else week_start end,
    week_used = (v_state ->> 'week_used')::int + 1
  where user_id = p_user;
  return private.ai_state(p_user) || '{"allowed": true}';
end $$;

-- Devolve a pergunta quando a IA não respondeu.
create or replace function public.give_back_ai_question(p_user uuid) returns void
language sql security definer set search_path = '' as $$
  update public.ai_limits set window_used = greatest(0, window_used - 1), week_used = greatest(0, week_used - 1) where user_id = p_user;
$$;

revoke all on function public.take_ai_question(uuid), public.give_back_ai_question(uuid) from public, anon, authenticated;
grant execute on function public.take_ai_question(uuid), public.give_back_ai_question(uuid) to service_role;

-- O que a tela mostra: quanto a pessoa já usou e quando renova.
create or replace function public.my_ai_limit() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when auth.uid() is null then null else private.ai_state(auth.uid()) end;
$$;
revoke all on function public.my_ai_limit() from public, anon;
grant execute on function public.my_ai_limit() to authenticated;

-- +Share: quantas divisões cada plano cria.
create or replace function private.guard_share_plan() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_plan text := private.plan_of(new.user_id);
begin
  if v_plan = 'premium' then return new; end if;
  if v_plan = 'free' then raise exception 'share_plan_required' using errcode = 'P0001'; end if;
  perform pg_advisory_xact_lock(hashtextextended('share:' || new.user_id::text, 0));
  if exists (select 1 from public.shared_subscriptions where user_id = new.user_id) then
    raise exception 'share_basic_limit' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists guard_share_plan on public.shared_subscriptions;
create trigger guard_share_plan before insert on public.shared_subscriptions
  for each row execute function private.guard_share_plan();

revoke all on function private.plan_of(uuid), private.ai_limits(text), private.ai_state(uuid), private.guard_share_plan() from public, anon, authenticated;

-- Conversa da Ctrl AI: só o servidor escreve. Assim ninguém forja uma fala da IA para enganá-la depois.
drop policy if exists "own_chat_all" on public.ai_chat_messages;
drop policy if exists "own_chat_select" on public.ai_chat_messages;
drop policy if exists "own_chat_delete" on public.ai_chat_messages;
create policy "own_chat_select" on public.ai_chat_messages for select using ((select auth.uid()) = user_id);
create policy "own_chat_delete" on public.ai_chat_messages for delete using ((select auth.uid()) = user_id);
revoke insert, update, truncate on public.ai_chat_messages from anon, authenticated;
notify pgrst, 'reload schema';
