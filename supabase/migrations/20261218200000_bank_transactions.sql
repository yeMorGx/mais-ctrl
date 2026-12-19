-- Extrato importado pela própria pessoa (arquivo OFX ou CSV do banco). O arquivo é lido no navegador;
-- só os lançamentos confirmados chegam aqui.
create table if not exists public.bank_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source text not null default 'Extrato importado',   -- ex.: "Nubank conta 12345-6" ou o nome do arquivo
  posted_on date not null,
  description text not null,
  amount numeric(14,2) not null,                       -- negativo = saída, positivo = entrada
  category text not null default 'Outros',
  fitid text,
  hash text not null,                                  -- data + valor + descrição: impede importar duas vezes
  created_at timestamptz not null default now(),
  unique (user_id, hash)
);
create index if not exists bank_transactions_user_date_idx on public.bank_transactions (user_id, posted_on desc);
grant select, insert, update, delete on public.bank_transactions to authenticated;
grant all on public.bank_transactions to service_role;
alter table public.bank_transactions enable row level security;
drop policy if exists "bank_transactions_own" on public.bank_transactions;
create policy "bank_transactions_own" on public.bank_transactions for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
