-- Excluir a conta de verdade. Só a função de servidor delete-account chama (service_role).
-- Tudo acontece numa transação: ou apaga tudo, ou não apaga nada.
create or replace function public.delete_account(_user_id uuid)
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  _email text;
  _table text;
begin
  select lower(email) into _email from auth.users where id = _user_id;
  if not found then raise exception 'Conta não encontrada'; end if;

  -- +2 de que a pessoa é dona: o espaço acaba para os dois.
  delete from public.couples where owner_id = _user_id;

  -- +2 de que a pessoa é convidada: o espaço fica com o dono, sem os dados pessoais dela.
  update public.couple_bills b set created_by = c.owner_id, payer = nullif(b.payer, _user_id)
    from public.couples c where c.id = b.couple_id and c.partner_id = _user_id and (b.created_by = _user_id or b.payer = _user_id);
  update public.couple_dreams d set created_by = c.owner_id
    from public.couples c where c.id = d.couple_id and c.partner_id = _user_id and d.created_by = _user_id;
  update public.couple_assets a set created_by = c.owner_id
    from public.couples c where c.id = a.couple_id and c.partner_id = _user_id and a.created_by = _user_id;
  delete from public.couple_incomes where member_id = _user_id;
  delete from public.couple_dream_contributions where member_id = _user_id;
  delete from public.couple_activities where actor_id = _user_id;
  delete from public.couple_checkins where completed_by = _user_id;
  delete from public.couple_investments where created_by = _user_id;
  delete from public.couple_expenses where created_by = _user_id;
  delete from public.couple_invites where sender_id = _user_id or lower(invitee_email) = _email;
  update public.couples set partner_id = null, status = 'pending', updated_at = now() where partner_id = _user_id;

  delete from public.invites where lower(to_email) = _email;
  delete from public.password_reset_codes where lower(email) = _email;
  delete from public.support_contacts where lower(email) = _email;
  update public.user_roles set created_by = null where created_by = _user_id;
  -- referrals.referred_user_id fica: é só um código, e a comissão pertence a quem indicou.

  -- Toda tabela com user_id, inclusive as que forem criadas depois.
  for _table in
    select c.table_name from information_schema.columns c
    join information_schema.tables t on t.table_schema = c.table_schema and t.table_name = c.table_name
    where c.table_schema = 'public' and c.column_name = 'user_id' and c.udt_name = 'uuid' and t.table_type = 'BASE TABLE'
  loop
    execute format('delete from public.%I where user_id = $1', _table) using _user_id;
  end loop;

  delete from public.profiles where id = _user_id;
  delete from auth.users where id = _user_id;
end $function$;

revoke all on function public.delete_account(uuid) from public, anon, authenticated;
grant execute on function public.delete_account(uuid) to service_role;
