-- Desenho de fundo do cartão (arcos, ondas, liso...).
alter table public.user_cards add column if not exists pattern text not null default 'arcos' check (char_length(pattern) <= 20);

-- Assinatura pode ser cobrada em um cartão cadastrado. Excluir o cartão mantém a assinatura.
alter table public.subscriptions add column if not exists card_id uuid references public.user_cards(id) on delete set null;
create index if not exists subscriptions_card_idx on public.subscriptions (card_id);

-- Meses em que a pessoa marcou a assinatura como paga (as parcelas usam current_installment e as faturas, is_paid).
create table if not exists public.subscription_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subscription_id uuid not null references public.subscriptions(id) on delete cascade,
  month date not null check (extract(day from month) = 1),
  paid_at timestamptz not null default now(),
  unique (subscription_id, month)
);
create index if not exists subscription_payments_user_idx on public.subscription_payments (user_id, month);
grant select, insert, update, delete on public.subscription_payments to authenticated;
grant all on public.subscription_payments to service_role;
alter table public.subscription_payments enable row level security;
drop policy if exists "subscription_payments_own" on public.subscription_payments;
create policy "subscription_payments_own" on public.subscription_payments for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (
    select 1 from public.subscriptions s where s.id = subscription_id and s.user_id = auth.uid()));
