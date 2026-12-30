-- Regras de acesso mais estritas: cada mudança passa pelo caminho que confere quem pode fazê-la.

-- 1) Recuperar senha: código de 6 números, 5 tentativas por código, 5 pedidos por hora e 10 por dia para cada e-mail.
alter table public.password_reset_codes add column if not exists attempts smallint not null default 0;
comment on table public.password_reset_codes is 'Códigos de recuperação de senha. Só o servidor lê e grava.';

create or replace function public.create_reset_code(_email text, _code text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  e text := lower(trim(_email));
begin
  if _code !~ '^[0-9]{6}$' then raise exception 'Código fora do formato'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(e, 0));
  delete from public.password_reset_codes where created_at < now() - interval '1 day';
  -- Conta também os e-mails sem conta, para a resposta não revelar quem tem cadastro.
  if (select count(*) from public.password_reset_codes where email = e and created_at > now() - interval '1 hour') >= 5
    or (select count(*) from public.password_reset_codes where email = e) >= 10 then
    return 'limit';
  end if;
  update public.password_reset_codes set used = true where email = e and not used;
  insert into public.password_reset_codes (email, code, expires_at) values (e, _code, now() + interval '10 minutes');
  if exists (select 1 from auth.users u where lower(u.email) = e) then return 'ok'; end if;
  return 'unknown';
end $$;

-- Gasta uma tentativa e devolve de quem é a conta só quando o código confere.
create or replace function public.check_reset_code(_email text, _code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  e text := lower(trim(_email));
  expected text;
begin
  update public.password_reset_codes set attempts = attempts + 1
  where id = (
    select id from public.password_reset_codes
    where email = e and not used and expires_at > now()
    order by created_at desc limit 1 for update
  ) and attempts < 5
  returning code into expected;
  if expected is null or expected is distinct from _code then return null; end if;
  return (select u.id from auth.users u where lower(u.email) = e limit 1);
end $$;

create or replace function public.cleanup_expired_reset_codes() returns void
language sql security definer set search_path = '' as $$
  delete from public.password_reset_codes where created_at < now() - interval '1 day';
$$;

revoke all on function public.create_reset_code(text, text), public.check_reset_code(text, text), public.cleanup_expired_reset_codes() from public, anon, authenticated;
grant execute on function public.create_reset_code(text, text), public.check_reset_code(text, text), public.cleanup_expired_reset_codes() to service_role;

-- 2) Comissões, saques e afiliados: só o servidor e a administração gravam.
drop policy if exists "Affiliates can create payout requests" on public.payout_requests;
drop policy if exists "Users can create their own affiliate record" on public.affiliates;
drop policy if exists "Users can update their own affiliate record" on public.affiliates;
revoke all on function public.release_pending_commissions() from public, anon, authenticated;
grant execute on function public.release_pending_commissions() to service_role;

-- 3) +Couple: o par só entra aceitando um convite de quem criou o espaço.
drop policy if exists "couples_insert_owner" on public.couples;
create policy "couples_insert_owner" on public.couples for insert to authenticated
  with check (owner_id = auth.uid() and partner_id is null and status = 'pending');
revoke update on public.couples from anon, authenticated;
grant update (couple_name, started_at, cover_path, cover_y) on public.couples to authenticated;

drop policy if exists "invites_insert_sender" on public.couple_invites;
create policy "invites_insert_sender" on public.couple_invites for insert to authenticated
  with check (sender_id = auth.uid() and status = 'pending'
    and exists (select 1 from public.couples c where c.id = couple_id and c.owner_id = auth.uid() and c.partner_id is null));
drop policy if exists "invites_select_by_token" on public.couple_invites;
drop policy if exists "invites_update_related" on public.couple_invites;
revoke update on public.couple_invites from anon, authenticated;

CREATE OR REPLACE FUNCTION public.accept_couple_invite(_token text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_invite public.couple_invites%ROWTYPE;
  v_couple public.couples%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT * INTO v_invite FROM public.couple_invites WHERE token = _token FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Convite inválido';
  END IF;
  IF v_invite.status <> 'pending' THEN
    RAISE EXCEPTION 'Convite já usado ou expirado';
  END IF;
  IF v_invite.expires_at < now() THEN
    RAISE EXCEPTION 'Convite expirado';
  END IF;

  SELECT * INTO v_couple FROM public.couples WHERE id = v_invite.couple_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Casal não encontrado';
  END IF;
  IF v_invite.sender_id IS DISTINCT FROM v_couple.owner_id THEN
    RAISE EXCEPTION 'Convite inválido';
  END IF;
  IF v_couple.owner_id = auth.uid() THEN
    RAISE EXCEPTION 'Você é o criador deste espaço';
  END IF;
  IF v_couple.partner_id IS NOT NULL AND v_couple.partner_id <> auth.uid() THEN
    RAISE EXCEPTION 'Este espaço já tem um parceiro';
  END IF;

  UPDATE public.couples
    SET partner_id = auth.uid(), status = 'active', updated_at = now()
    WHERE id = v_couple.id;

  UPDATE public.couple_invites
    SET status = 'accepted', accepted_at = now()
    WHERE id = v_invite.id;

  RETURN v_couple.id;
END;
$$;

-- 4) +Share: o convite não muda de divisão, e ninguém entra sem aceitar.
drop policy if exists "Users can create invites for their subscriptions" on public.invites;
create policy "Users can create invites for their subscriptions" on public.invites for insert
  with check (from_user_id = auth.uid()
    and exists (select 1 from public.shared_subscriptions s where s.id = shared_subscription_id and s.user_id = auth.uid()));
drop policy if exists "Users can update invites they received" on public.invites;
drop policy if exists "Owners can update their invites" on public.invites;
revoke update on public.invites from anon, authenticated;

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

  if inv.from_user_id is distinct from sub.user_id then
    raise exception 'Este convite não vale mais';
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
  share := case when sub.split_mode = 'custom' then 0
                else trunc(sub.total_value / (n + 1), 2) end;

  insert into public.shared_subscription_partners
    (shared_subscription_id, user_id, name, email, value, status)
  values (sub.id, uid, my_name, coalesce(my_email, ''), share, 'active');

  if sub.split_mode <> 'custom' then
    -- todos pagam a mesma parte; os centavos que sobram ficam com o dono, para a soma fechar
    update public.shared_subscription_partners
      set value = case when user_id = sub.user_id then sub.total_value - share * n else share end,
          updated_at = now()
      where shared_subscription_id = sub.id;
  end if;

  update public.invites
    set status = 'accepted', to_email = my_email, accepted_at = now(), updated_at = now()
    where id = inv.id;

  return json_build_object('result', 'accepted', 'value', share, 'name', sub.name, 'split_mode', sub.split_mode);
end;
$$;

-- Direto pelo app, o dono só coloca a si mesmo ou alguém sem conta. Quem tem conta entra pelo aceite, que roda com outra permissão.
create or replace function private.guard_share_partner() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user in ('anon', 'authenticated') and new.user_id is not null and new.user_id is distinct from auth.uid()
    and (tg_op = 'INSERT' or new.user_id is distinct from old.user_id) then
    raise exception 'A pessoa precisa aceitar o convite' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists guard_share_partner on public.shared_subscription_partners;
create trigger guard_share_partner before insert or update on public.shared_subscription_partners
  for each row execute function private.guard_share_partner();

-- 5) Perfil: o e-mail acompanha o do login. Só a administração e o servidor mudam.
create or replace function private.guard_profile_email() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user in ('anon', 'authenticated') and not public.has_role(auth.uid(), 'admin') then
    if tg_op = 'INSERT' then
      new.email := auth.jwt() ->> 'email';
    elsif new.email is distinct from old.email then
      raise exception 'O e-mail só muda pelo login' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists guard_profile_email on public.profiles;
create trigger guard_profile_email before insert or update on public.profiles
  for each row execute function private.guard_profile_email();

-- 6) Ctrl AI: a pessoa lê quantas perguntas usou, e só o servidor conta.
drop policy if exists "own_usage_all" on public.ai_usage;
drop policy if exists "own_usage_select" on public.ai_usage;
create policy "own_usage_select" on public.ai_usage for select using (auth.uid() = user_id);
revoke insert, update, delete, truncate on public.ai_usage from anon, authenticated;

-- 7) Fotos de perfil: o endereço de cada foto segue público, mas a lista não.
drop policy if exists "Avatar images are publicly accessible" on storage.objects;
drop policy if exists "Users can view their own avatar" on storage.objects;
create policy "Users can view their own avatar" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- 8) Opiniões e suporte: ninguém escreve no lugar de outra pessoa. O suporte entra pela função send-support-email.
drop policy if exists "Anyone can submit feedback" on public.user_feedback;
create policy "Anyone can submit feedback" on public.user_feedback for insert
  with check ((user_id is null or user_id = auth.uid()) and show_on_landing is not true);
drop policy if exists "Anyone can create support contacts" on public.support_contacts;

-- 9) Cada pessoa só pergunta sobre os próprios papéis.
create or replace function public.has_role(_user_id uuid, _role text) returns boolean
language sql stable security definer set search_path = public as $$
  select (coalesce(auth.role(), '') not in ('anon', 'authenticated') or _user_id = auth.uid())
    and exists (select 1 from public.user_roles where user_id = _user_id and role::text = _role)
$$;

-- 10) Contagem dos e-mails de convite por pessoa.
create table if not exists public.email_sends (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null,
  created_at timestamptz not null default now()
);
create index if not exists email_sends_user on public.email_sends (user_id, kind, created_at);
alter table public.email_sends enable row level security;
revoke all on public.email_sends from anon, authenticated;
