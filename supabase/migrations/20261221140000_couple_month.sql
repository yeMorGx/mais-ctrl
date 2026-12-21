-- +2: contas que se repetem, quem pagou cada uma e o acerto do mês.
create table if not exists public.couple_bills (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  category text not null default 'Outros' check (char_length(category) <= 40),
  amount numeric(14,2) not null check (amount > 0),
  due_day smallint not null check (due_day between 1 and 31),
  varies boolean not null default false,
  start_month date not null check (extract(day from start_month) = 1),
  end_month date check (extract(day from end_month) = 1),   -- gasto avulso: igual ao start_month; vazio = todo mês
  every_months smallint not null default 1 check (every_months between 1 and 12),  -- 12 = uma vez por ano
  payer uuid references auth.users(id) on delete set null,  -- quem costuma pagar
  split text check (split in ('equal', 'income', 'custom')),  -- vazio = regra do casal
  owner_pct numeric(5,2) check (owner_pct between 0 and 100),  -- parte de quem criou o espaço, em split = custom
  source_id uuid,                                           -- item do Meu espaço de onde veio, para não trazer duas vezes
  website text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint couple_bills_custom check (split is distinct from 'custom' or owner_pct is not null),
  constraint couple_bills_period check (end_month is null or end_month >= start_month)
);
create index if not exists couple_bills_couple_idx on public.couple_bills (couple_id);

create table if not exists public.couple_bill_months (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  bill_id uuid not null references public.couple_bills(id) on delete cascade,
  month date not null check (extract(day from month) = 1),
  amount numeric(14,2) check (amount > 0),
  paid_at timestamptz,
  paid_by uuid references auth.users(id) on delete set null,
  unique (bill_id, month)
);
create index if not exists couple_bill_months_couple_idx on public.couple_bill_months (couple_id, month);

-- Cada transferência feita para acertar um mês.
create table if not exists public.couple_settlements (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  month date not null check (extract(day from month) = 1),
  from_user uuid not null references auth.users(id) on delete cascade,
  to_user uuid not null references auth.users(id) on delete cascade,
  amount numeric(14,2) not null check (amount > 0),
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (from_user <> to_user)
);
create index if not exists couple_settlements_couple_idx on public.couple_settlements (couple_id, month);

-- Como o casal divide as contas quando a conta não diz outra coisa.
create table if not exists public.couple_split (
  couple_id uuid primary key references public.couples(id) on delete cascade,
  mode text not null default 'equal' check (mode in ('equal', 'income', 'custom')),
  owner_pct numeric(5,2) not null default 50 check (owner_pct between 0 and 100),
  updated_at timestamptz not null default now()
);

grant select, insert, update, delete on public.couple_bills, public.couple_bill_months, public.couple_settlements, public.couple_split to authenticated;
grant all on public.couple_bills, public.couple_bill_months, public.couple_settlements, public.couple_split to service_role;
alter table public.couple_bills enable row level security;
alter table public.couple_bill_months enable row level security;
alter table public.couple_settlements enable row level security;
alter table public.couple_split enable row level security;

drop policy if exists "couple_bills_members" on public.couple_bills;
create policy "couple_bills_members" on public.couple_bills for all to authenticated
  using (public.is_couple_member(couple_id, auth.uid()))
  with check (public.is_couple_member(couple_id, auth.uid()) and (payer is null or public.is_couple_member(couple_id, payer)));
drop policy if exists "couple_bill_months_members" on public.couple_bill_months;
create policy "couple_bill_months_members" on public.couple_bill_months for all to authenticated
  using (public.is_couple_member(couple_id, auth.uid()))
  with check (public.is_couple_member(couple_id, auth.uid()) and (paid_by is null or public.is_couple_member(couple_id, paid_by))
    and exists (select 1 from public.couple_bills b where b.id = bill_id and b.couple_id = couple_bill_months.couple_id));
drop policy if exists "couple_settlements_members" on public.couple_settlements;
create policy "couple_settlements_members" on public.couple_settlements for all to authenticated
  using (public.is_couple_member(couple_id, auth.uid()))
  with check (public.is_couple_member(couple_id, auth.uid()) and created_by = auth.uid()
    and public.is_couple_member(couple_id, from_user) and public.is_couple_member(couple_id, to_user));
drop policy if exists "couple_split_members" on public.couple_split;
create policy "couple_split_members" on public.couple_split for all to authenticated
  using (public.is_couple_member(couple_id, auth.uid())) with check (public.is_couple_member(couple_id, auth.uid()));

-- O que já existia em couple_expenses vira conta nova (a tabela antiga fica guardada, sem uso).
insert into public.couple_bills (couple_id, created_by, name, category, amount, due_day, start_month, end_month, every_months, source_id)
select e.couple_id, e.created_by, left(btrim(e.name), 60), left(coalesce(nullif(btrim(e.category), ''), 'Outros'), 40), e.amount, extract(day from e.expense_date)::smallint,
  date_trunc('month', e.expense_date)::date, case when e.recurrence = 'one_time' then date_trunc('month', e.expense_date)::date end,
  case when e.recurrence = 'yearly' then 12 else 1 end, e.id
from public.couple_expenses e
where e.amount > 0 and btrim(e.name) <> '' and not exists (select 1 from public.couple_bills b where b.source_id = e.id);
insert into public.couple_bill_months (couple_id, bill_id, month, amount, paid_at, paid_by)
select e.couple_id, b.id, b.start_month, e.amount, e.updated_at, e.created_by
from public.couple_expenses e join public.couple_bills b on b.source_id = e.id where e.status = 'paid'
on conflict (bill_id, month) do nothing;

-- O guardado de cada sonho é a soma dos aportes, então desfazer ou editar um aporte corrige o total.
create or replace function public.couple_dream_recalc() returns trigger
language plpgsql security invoker set search_path = public as $$
declare d uuid := coalesce(new.dream_id, old.dream_id); total numeric;
begin
  select coalesce(sum(amount), 0) into total from public.couple_dream_contributions where dream_id = d;
  update public.couple_dreams set current_amount = total, achieved = total >= target_amount,
    achieved_at = case when total >= target_amount then coalesce(achieved_at, now()) end where id = d;
  return coalesce(new, old);
end $$;
drop trigger if exists couple_dream_recalc on public.couple_dream_contributions;
create trigger couple_dream_recalc after insert or update or delete on public.couple_dream_contributions
  for each row execute function public.couple_dream_recalc();

-- Quem foi convidado não conseguia sair: a regra de update exige continuar sendo do casal depois da mudança.
create or replace function public.leave_couple(_couple_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.couples set partner_id = null, status = 'pending', updated_at = now()
  where id = _couple_id and partner_id = auth.uid();
  if not found then raise exception 'Você não faz parte deste espaço'; end if;
end $$;
revoke all on function public.leave_couple(uuid) from public, anon;
grant execute on function public.leave_couple(uuid) to authenticated;

-- Cada perfil só é visível para o próprio dono, então um não via o nome do outro. Aqui saem só nome e foto, e só entre os dois.
create or replace function public.couple_members(_couple_id uuid) returns table (id uuid, full_name text, avatar_url text)
language sql stable security definer set search_path = public as $$
  select p.id, p.full_name, p.avatar_url from public.couples c join public.profiles p on p.id in (c.owner_id, c.partner_id)
  where c.id = _couple_id and public.is_couple_member(_couple_id, auth.uid())
$$;
revoke all on function public.couple_members(uuid) from public, anon;
grant execute on function public.couple_members(uuid) to authenticated;
