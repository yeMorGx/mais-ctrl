-- Ano grátis no lançamento (cupom de 100% por 12 meses, aplicado no lançamento).
-- Uma linha por assinatura do Stripe que PAGOU. Só o webhook do Stripe escreve (service role).
create table if not exists public.free_year_claims (
  stripe_subscription_id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  stripe_customer_id text,
  stripe_invoice_id text not null,
  amount_paid integer not null check (amount_paid > 0),
  paid_at timestamptz not null,
  applied_at timestamptz,            -- preenchido quando o cupom for aplicado no lançamento
  created_at timestamptz not null default now()
);
create index if not exists free_year_claims_user_idx on public.free_year_claims (user_id);

alter table public.free_year_claims enable row level security;
revoke all on public.free_year_claims from anon, authenticated;
grant select on public.free_year_claims to authenticated;
grant all on public.free_year_claims to service_role;
drop policy if exists "free_year_claims_own_read" on public.free_year_claims;
create policy "free_year_claims_own_read" on public.free_year_claims for select to authenticated
  using (user_id = auth.uid());

-- Corte do ano grátis: vazio = aberto até o lançamento. Quem edita é o admin (site_settings).
insert into public.site_settings (key, value)
values ('free_year_cutoff', 'null'::jsonb)
on conflict (key) do nothing;
