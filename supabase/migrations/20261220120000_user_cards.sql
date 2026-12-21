-- Cartões que a pessoa cadastra para ver no painel. Nunca guarda número completo, validade, CVV nem senha:
-- a coluna last4 só aceita exatamente 4 dígitos.
create table if not exists public.user_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  bank text check (char_length(bank) <= 40),
  last4 text not null check (last4 ~ '^[0-9]{4}$'),
  network text check (network in ('visa', 'mastercard', 'elo', 'amex', 'hipercard')),
  kind text not null default 'credit' check (kind in ('credit', 'debit', 'both')),
  format text not null default 'physical' check (format in ('physical', 'virtual')),
  color text not null default 'grafite' check (char_length(color) <= 20),
  closing_day smallint check (closing_day between 1 and 31),
  due_day smallint check (due_day between 1 and 31),
  credit_limit numeric(14,2) check (credit_limit >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Fatura é única por nome de cartão e mês, então o apelido não pode repetir na mesma conta.
create unique index if not exists user_cards_user_name_idx on public.user_cards (user_id, lower(btrim(name)));
grant select, insert, update, delete on public.user_cards to authenticated;
grant all on public.user_cards to service_role;
alter table public.user_cards enable row level security;
drop policy if exists "user_cards_own" on public.user_cards;
create policy "user_cards_own" on public.user_cards for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Fatura e parcela podem apontar para um cartão cadastrado. Excluir o cartão mantém o lançamento.
alter table public.credit_card_bills add column if not exists card_id uuid references public.user_cards(id) on delete set null;
alter table public.card_installments add column if not exists card_id uuid references public.user_cards(id) on delete set null;
create index if not exists credit_card_bills_card_idx on public.credit_card_bills (card_id);
create index if not exists card_installments_card_idx on public.card_installments (card_id);
