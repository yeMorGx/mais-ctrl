-- +Couple: criar o espaço é do Premium (um assina, os dois usam). Mesma regra de plano do painel.
-- Quem é convidado continua entrando sem plano, e os espaços que já existem não mudam.
drop policy if exists "couples_insert_owner" on public.couples;
create policy "couples_insert_owner" on public.couples for insert to authenticated
  with check (owner_id = (select auth.uid()) and partner_id is null and status = 'pending' and exists (
    select 1 from public.user_subscriptions s where s.user_id = (select auth.uid()) and (
      (s.plan::text = 'lifetime' and s.status::text = 'active')
      or (s.plan::text = 'premium' and (s.status::text = 'active'
        or (s.status::text = 'canceled' and (s.current_period_end is null or s.current_period_end > now())))))));
