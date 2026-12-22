-- Dados para o recap do ano: uma foto por mês do que cada pessoa tinha cadastrado.
-- Sem isso o ano não fecha: renda, preço de assinatura e valor investido são sobrescritos quando mudam,
-- e apagar uma assinatura ou um gasto fixo apaga junto os pagamentos dos meses passados.
-- `data` usa os mesmos nomes de MonthSources (src/lib/monthTotal.ts): o recap refaz a conta com a mesma função da Visão geral.

create table if not exists public.recap_months (
  user_id uuid not null references auth.users(id) on delete cascade,
  month date not null check (extract(day from month) = 1),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, month)
);

alter table public.recap_months enable row level security;
revoke all on public.recap_months from anon, authenticated;
grant select on public.recap_months to authenticated;
grant all on public.recap_months to service_role;

-- Cada pessoa só lê a própria foto. Só a rotina diária grava.
drop policy if exists "recap_months_own_read" on public.recap_months;
create policy "recap_months_own_read" on public.recap_months for select to authenticated using (auth.uid() = user_id);

-- Regrava a foto do mês atual. Quando o mês vira, a última foto dele fica como está.
create or replace function private.capture_recap_month(p_day date default (now() at time zone 'America/Sao_Paulo')::date)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_from date := date_trunc('month', p_day)::date;
  v_to date := (date_trunc('month', p_day) + interval '1 month')::date;
  v_count integer;
begin
  insert into public.recap_months (user_id, month, data, updated_at)
  select u.id, v_from, jsonb_build_object(
    'v', 1,
    'salary', (select p.answers -> 'salary' from public.user_dashboard_prefs p where p.user_id = u.id),
    'subscriptions', (
      select coalesce(jsonb_agg(x.j), '[]'::jsonb) from (
        select jsonb_build_object('id', s.id, 'name', s.name, 'value', s.value, 'frequency', s.frequency, 'renewal_date', s.renewal_date,
          'trial_end_date', s.trial_end_date, 'website', s.website, 'next_value', s.next_value, 'card_id', s.card_id) as j
        from public.subscriptions s where s.user_id = u.id and s.is_active
        union all
        -- Dividida, dono: só a parte dele. Sem a linha dele, o valor total.
        select jsonb_build_object('id', 'shared-' || s.id, 'name', s.name, 'frequency', s.frequency, 'renewal_date', s.renewal_date,
          'value', coalesce((select p.value from public.shared_subscription_partners p where p.shared_subscription_id = s.id and p.user_id = u.id limit 1), s.total_value))
        from public.shared_subscriptions s where s.user_id = u.id and s.is_active
        union all
        -- Dividida, convidado: a parte que ele paga.
        select jsonb_build_object('id', 'partner-' || p.id, 'name', s.name, 'value', p.value, 'frequency', s.frequency, 'renewal_date', s.renewal_date)
        from public.shared_subscription_partners p join public.shared_subscriptions s on s.id = p.shared_subscription_id
        where p.user_id = u.id and s.user_id <> u.id and s.is_active
      ) x),
    'payments', (select coalesce(jsonb_agg(jsonb_build_object('subscription_id', t.subscription_id, 'month', t.month)), '[]'::jsonb)
      from public.subscription_payments t where t.user_id = u.id and t.month >= v_from and t.month < v_to),
    'bills', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'card_id', t.card_id, 'card_name', t.card_name, 'reference_month', t.reference_month,
        'amount', t.amount, 'due_date', t.due_date, 'is_paid', t.is_paid)), '[]'::jsonb)
      from public.credit_card_bills t where t.user_id = u.id and t.reference_month >= v_from and t.reference_month < v_to),
    'installments', (select coalesce(jsonb_agg(to_jsonb(t) - 'user_id'), '[]'::jsonb) from public.card_installments t where t.user_id = u.id),
    'fixed', (select coalesce(jsonb_agg(to_jsonb(t) - 'user_id'), '[]'::jsonb) from public.fixed_expenses t where t.user_id = u.id),
    'fixedMonths', (select coalesce(jsonb_agg(to_jsonb(t) - 'user_id'), '[]'::jsonb)
      from public.fixed_expense_months t where t.user_id = u.id and t.month >= v_from and t.month < v_to),
    'financings', (select coalesce(jsonb_agg(to_jsonb(t) - 'user_id' - 'notes'), '[]'::jsonb) from public.financings t where t.user_id = u.id and t.status = 'active'),
    'loans', (select coalesce(jsonb_agg(to_jsonb(t) - 'user_id' - 'notes'), '[]'::jsonb) from public.loans t where t.user_id = u.id and t.status = 'active'),
    'debts', (select coalesce(jsonb_agg(to_jsonb(t) - 'user_id' - 'description'), '[]'::jsonb) from public.debts t where t.user_id = u.id and t.type = 'i_owe'),
    'purchases', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'store', t.store, 'amount', t.amount, 'purchased_on', t.purchased_on,
        'kind', t.kind, 'category', t.category)), '[]'::jsonb)
      from public.web_purchases t where t.user_id = u.id and t.purchased_on >= v_from and t.purchased_on < v_to),
    -- Patrimônio no fim do mês e o que entrou ou saiu dele.
    'investments', (select coalesce(jsonb_agg(to_jsonb(t) - 'user_id' - 'notes'), '[]'::jsonb) from public.investments t where t.user_id = u.id),
    'trades', (select coalesce(jsonb_agg(jsonb_build_object('investment_id', t.investment_id, 'side', t.side, 'traded_on', t.traded_on,
        'quantity', t.quantity, 'price', t.price, 'fees', t.fees, 'estimated', t.estimated)), '[]'::jsonb)
      from public.investment_trades t where t.user_id = u.id and t.traded_on >= v_from and t.traded_on < v_to),
    -- O que a pessoa guardou nos sonhos do +2.
    'dreams', (select coalesce(jsonb_agg(jsonb_build_object('name', d.name, 'amount', c.amount, 'on', c.contributed_on)), '[]'::jsonb)
      from public.couple_dream_contributions c join public.couple_dreams d on d.id = c.dream_id
      where c.member_id = u.id and c.contributed_on >= v_from and c.contributed_on < v_to)
  ), now()
  from auth.users u
  on conflict (user_id, month) do update set data = excluded.data, updated_at = excluded.updated_at;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke all on function private.capture_recap_month(date) from public, anon, authenticated;

-- Todo dia às 23:50 de Brasília (02:50 UTC): a foto do último dia fecha o mês.
select cron.unschedule('recap-month') where exists (select 1 from cron.job where jobname = 'recap-month');
select cron.schedule('recap-month', '50 2 * * *', $$select private.capture_recap_month()$$);
