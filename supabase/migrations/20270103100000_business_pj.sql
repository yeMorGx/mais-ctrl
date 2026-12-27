-- Negócio para quem trabalha PJ: contratos, guardado para férias e 13º, pró-labore e impostos. Só o dono abre.
alter table public.business_profiles drop constraint if exists business_profiles_kind_check;
alter table public.business_profiles add constraint business_profiles_kind_check check (kind in ('mei', 'pj', 'outro'));
alter table public.business_profiles
  add column if not exists pro_labore numeric(12,2) not null default 0 check (pro_labore >= 0),
  add column if not exists payroll_months jsonb not null default '{}' check (jsonb_typeof(payroll_months) = 'object' and pg_column_size(payroll_months) < 4000), -- meses em que o pró-labore foi outro
  add column if not exists tax_mode text not null default 'fator_r' check (tax_mode in ('fator_r', 'fixed')),
  add column if not exists tax_rate numeric(5,2) check (tax_rate between 0 and 100);

create table if not exists public.business_contracts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client text not null check (char_length(client) between 1 and 80),
  contact text check (char_length(contact) <= 60),
  phone text check (phone ~ '^\d{10,13}$'),
  amount numeric(12,2) not null check (amount > 0),
  value_since date,                                                           -- desde quando o valor é este
  starts_on date not null,
  ends_on date check (ends_on >= starts_on),                                  -- vazio: sem prazo
  notice_days smallint check (notice_days between 0 and 365),
  issue_day smallint not null check (issue_day between 1 and 31),
  pay_day smallint not null check (pay_day between 1 and 31),
  paid_break boolean not null default false,                                  -- o cliente paga também o mês de férias
  created_at timestamptz not null default now()
);
create index if not exists business_contracts_user_idx on public.business_contracts (user_id);

create table if not exists public.business_saves (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  month text check (month ~ '^\d{4}-(0[1-9]|1[0-2])$'),                       -- mês a que o dinheiro se refere; vazio: avulso
  saved_on date not null,
  vacation numeric(12,2) not null default 0,                                  -- negativo: usou
  thirteenth numeric(12,2) not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, month)
);

alter table public.business_entries
  add column if not exists contract_id uuid references public.business_contracts(id) on delete set null,
  add column if not exists contract_month text check (contract_month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  add column if not exists tax text check (tax in ('das', 'inss')),
  add column if not exists tax_month text check (tax_month ~ '^\d{4}-(0[1-9]|1[0-2])$');
-- A mesma nota não é emitida duas vezes no mês, e o mesmo imposto não é pago duas vezes.
create unique index if not exists business_entries_contract_key on public.business_entries (user_id, contract_id, contract_month);
create unique index if not exists business_entries_tax_key on public.business_entries (user_id, tax, tax_month);
create index if not exists business_entries_contract_idx on public.business_entries (contract_id);

do $$
declare
  t text;
begin
  foreach t in array array['business_contracts', 'business_saves'] loop
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_own', t);
    execute format('create policy %I on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t || '_own', t);
  end loop;
end $$;

drop policy if exists "business_entries_own" on public.business_entries;
create policy "business_entries_own" on public.business_entries for all to authenticated using (user_id = auth.uid())
  with check (user_id = auth.uid()
    and (fixed_id is null or exists (select 1 from public.business_fixed f where f.id = fixed_id and f.user_id = auth.uid()))
    and (contract_id is null or exists (select 1 from public.business_contracts c where c.id = contract_id and c.user_id = auth.uid())));
