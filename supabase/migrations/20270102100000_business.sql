-- Meu negócio, etapa 1: caixa, contas, retiradas e resumo do contador. Só o dono abre.
create table if not exists public.business_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  trade text check (char_length(trade) <= 60),
  kind text not null default 'mei' check (kind in ('mei', 'outro')),
  opened_on date,                                                             -- mês de abertura: teto proporcional
  start_on date not null,                                                     -- dia do saldo; o caixa só conta o que veio depois
  start_balance numeric(12,2) not null default 0,
  reserve numeric(12,2) not null default 0 check (reserve >= 0),
  billed_months jsonb not null default '{}' check (jsonb_typeof(billed_months) = 'object' and pg_column_size(billed_months) < 4000),
  charge_note text check (char_length(charge_note) <= 200),
  same_income boolean not null default false,                                 -- a renda já cadastrada é este mesmo dinheiro
  created_at timestamptz not null default now()
);

create table if not exists public.business_fixed (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  category text not null default 'Outros' check (char_length(category) <= 40),
  amount numeric(12,2) not null check (amount > 0),
  due_day smallint not null check (due_day between 1 and 31),
  business_day boolean not null default false,                                -- em fim de semana ou feriado, vence no próximo dia útil
  subscription boolean not null default false,
  start_month text not null check (start_month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  end_month text check (end_month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  created_at timestamptz not null default now()
);
create index if not exists business_fixed_user_idx on public.business_fixed (user_id);

create table if not exists public.business_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('in', 'out')),
  title text not null check (char_length(title) between 1 and 80),
  detail text check (char_length(detail) <= 120),
  category text not null default 'Outros' check (char_length(category) <= 40),
  amount numeric(12,2) not null check (amount > 0),
  sold_on date,
  due_on date not null,
  paid_on date,                                                               -- vazio: em aberto
  phone text check (phone ~ '^\d{10,13}$'),
  fixed_id uuid references public.business_fixed(id) on delete set null,
  fixed_month text check (fixed_month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  part smallint check (part >= 1),
  parts smallint check (parts between 1 and 60),
  receipt_path text check (char_length(receipt_path) <= 200),
  created_at timestamptz not null default now(),
  unique (user_id, fixed_id, fixed_month)                                     -- a mesma conta fixa não é paga duas vezes no mês
);
create index if not exists business_entries_due_idx on public.business_entries (user_id, due_on);
create index if not exists business_entries_fixed_idx on public.business_entries (fixed_id);

create table if not exists public.business_draws (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  drawn_on date not null,
  note text check (char_length(note) <= 120),
  created_at timestamptz not null default now()
);
create index if not exists business_draws_user_idx on public.business_draws (user_id, drawn_on);

create table if not exists public.business_swaps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  category text not null default 'Outros' check (char_length(category) <= 40),
  amount numeric(12,2) not null check (amount > 0),
  swapped_on date not null,
  payer text not null check (payer in ('owner', 'business')),                 -- quem pagou a conta do outro
  settled_on date,
  created_at timestamptz not null default now()
);
create index if not exists business_swaps_user_idx on public.business_swaps (user_id);

create table if not exists public.business_months (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  month text not null check (month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  sent_on date not null,                                                      -- quando o resumo foi para o contador
  created_at timestamptz not null default now(),
  unique (user_id, month)
);

do $$
declare
  t text;
begin
  foreach t in array array['business_profiles', 'business_fixed', 'business_entries', 'business_draws', 'business_swaps', 'business_months'] loop
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_own', t);
    if t <> 'business_entries' then
      execute format('create policy %I on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t || '_own', t);
    end if;
  end loop;
end $$;
create policy "business_entries_own" on public.business_entries for all to authenticated using (user_id = auth.uid())
  with check (user_id = auth.uid() and (fixed_id is null or exists (select 1 from public.business_fixed f where f.id = fixed_id and f.user_id = auth.uid())));

-- Comprovantes: espaço privado. Caminho: <id da pessoa>/<arquivo>
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('business-files', 'business-files', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Owner reads business files" on storage.objects;
create policy "Owner reads business files" on storage.objects for select to authenticated
  using (bucket_id = 'business-files' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Owner adds business files" on storage.objects;
create policy "Owner adds business files" on storage.objects for insert to authenticated
  with check (bucket_id = 'business-files' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Owner removes business files" on storage.objects;
create policy "Owner removes business files" on storage.objects for delete to authenticated
  using (bucket_id = 'business-files' and (storage.foldername(name))[1] = auth.uid()::text);
