-- Casa do +Couple: listas de compras e tarefas por cômodo. Os dois veem e mexem em tudo.
create table public.couple_lists (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  created_by uuid references auth.users(id) on delete set null,
  name text not null check (char_length(btrim(name)) between 1 and 30),
  created_at timestamptz not null default now(),
  unique (id, couple_id)
);
create index couple_lists_couple on public.couple_lists (couple_id);
create index couple_lists_author on public.couple_lists (created_by);

create table public.couple_list_items (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  list_id uuid not null,
  added_by uuid references auth.users(id) on delete set null,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  qty text check (char_length(qty) <= 20),
  section text not null default 'outros' check (section in ('hortifruti', 'mercearia', 'frios', 'padaria', 'bebidas', 'limpeza', 'higiene', 'outros')),
  got_at timestamptz,                                          -- está no carrinho
  got_by uuid references auth.users(id) on delete set null,
  bought_on date,                                              -- a compra foi fechada: sai da lista e vira histórico
  created_at timestamptz not null default now(),
  -- O item é sempre do mesmo casal que a lista.
  foreign key (list_id, couple_id) references public.couple_lists (id, couple_id) on delete cascade
);
create index couple_list_items_couple on public.couple_list_items (couple_id, bought_on);
create index couple_list_items_list on public.couple_list_items (list_id, couple_id);
create index couple_list_items_added on public.couple_list_items (added_by);
create index couple_list_items_got on public.couple_list_items (got_by);

create table public.couple_chores (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  created_by uuid references auth.users(id) on delete set null,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  room text not null check (room in ('quarto', 'banheiro', 'cozinha', 'sala')),
  who uuid references auth.users(id) on delete set null,        -- vazio = os dois revezam
  first_who uuid references auth.users(id) on delete set null,  -- quem começa o rodízio
  start_on date not null,
  days smallint[] not null default '{}' check (days <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[] and cardinality(days) <= 7),  -- 0 = domingo; vazio = uma vez só
  every_weeks smallint not null default 1 check (every_weeks between 1 and 4),
  created_at timestamptz not null default now(),
  unique (id, couple_id)
);
create index couple_chores_couple on public.couple_chores (couple_id);
create index couple_chores_author on public.couple_chores (created_by);
create index couple_chores_who on public.couple_chores (who);
create index couple_chores_first on public.couple_chores (first_who);

create table public.couple_chore_done (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  chore_id uuid not null,
  day date not null,                                            -- o dia em que a tarefa caía
  done_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (chore_id, day),
  foreign key (chore_id, couple_id) references public.couple_chores (id, couple_id) on delete cascade
);
create index couple_chore_done_couple on public.couple_chore_done (couple_id, day);
create index couple_chore_done_chore on public.couple_chore_done (chore_id, couple_id);
create index couple_chore_done_by on public.couple_chore_done (done_by);

do $$ declare t text; begin
  foreach t in array array['couple_lists', 'couple_list_items', 'couple_chores', 'couple_chore_done'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('create policy "%s_read" on public.%I for select to authenticated using (public.is_couple_member(couple_id, (select auth.uid())))', t, t);
    execute format('create policy "%s_remove" on public.%I for delete to authenticated using (public.is_couple_member(couple_id, (select auth.uid())))', t, t);
  end loop;
end $$;

create policy "couple_lists_add" on public.couple_lists for insert to authenticated
  with check (public.is_couple_member(couple_id, (select auth.uid())) and created_by = (select auth.uid()));
create policy "couple_lists_edit" on public.couple_lists for update to authenticated
  using (public.is_couple_member(couple_id, (select auth.uid()))) with check (public.is_couple_member(couple_id, (select auth.uid())));

create policy "couple_list_items_add" on public.couple_list_items for insert to authenticated
  with check (public.is_couple_member(couple_id, (select auth.uid())) and added_by = (select auth.uid()) and (got_by is null or public.is_couple_member(couple_id, got_by)));
create policy "couple_list_items_edit" on public.couple_list_items for update to authenticated
  using (public.is_couple_member(couple_id, (select auth.uid())))
  with check (public.is_couple_member(couple_id, (select auth.uid())) and (got_by is null or public.is_couple_member(couple_id, got_by)) and (added_by is null or public.is_couple_member(couple_id, added_by)));

create policy "couple_chores_add" on public.couple_chores for insert to authenticated
  with check (public.is_couple_member(couple_id, (select auth.uid())) and created_by = (select auth.uid())
    and (who is null or public.is_couple_member(couple_id, who)) and (first_who is null or public.is_couple_member(couple_id, first_who)));
create policy "couple_chores_edit" on public.couple_chores for update to authenticated
  using (public.is_couple_member(couple_id, (select auth.uid())))
  with check (public.is_couple_member(couple_id, (select auth.uid()))
    and (who is null or public.is_couple_member(couple_id, who)) and (first_who is null or public.is_couple_member(couple_id, first_who)));

-- Cada um marca o que fez em seu próprio nome.
create policy "couple_chore_done_add" on public.couple_chore_done for insert to authenticated
  with check (public.is_couple_member(couple_id, (select auth.uid())) and done_by = (select auth.uid()));
revoke update on public.couple_chore_done from authenticated;

-- Fechar a compra: o que está no carrinho vira histórico e, com valor, entra uma conta avulsa já paga. Tudo ou nada.
-- Roda com as permissões de quem chama, então as regras das tabelas continuam valendo.
create function public.couple_close_shopping(_list_id uuid, _amount numeric, _payer uuid, _day date, _category text) returns int
language plpgsql security invoker set search_path = public as $$
declare
  _list public.couple_lists;
  _bill uuid;
  _n int;
begin
  -- Fecha a lista para o outro celular enquanto grava: dois toques juntos não viram duas contas.
  select * into _list from public.couple_lists where id = _list_id for update;
  if _list.id is null then raise exception 'list_not_found'; end if;
  if _day not between current_date - 7 and current_date + 1 then raise exception 'invalid_day'; end if;

  update public.couple_list_items set bought_on = _day where list_id = _list.id and got_at is not null and bought_on is null;
  get diagnostics _n = row_count;
  if _n = 0 then raise exception 'nothing_to_close'; end if;

  if _amount is not null then
    insert into public.couple_bills (couple_id, created_by, name, category, amount, due_day, start_month, end_month, payer)
    values (_list.couple_id, auth.uid(), _list.name, _category, _amount, extract(day from _day), date_trunc('month', _day), date_trunc('month', _day), _payer)
    returning id into _bill;
    insert into public.couple_bill_months (couple_id, bill_id, month, amount, paid_at, paid_by)
    values (_list.couple_id, _bill, date_trunc('month', _day), _amount, now(), _payer);
  end if;
  return _n;
end $$;
revoke all on function public.couple_close_shopping(uuid, numeric, uuid, date, text) from public, anon;
grant execute on function public.couple_close_shopping(uuid, numeric, uuid, date, text) to authenticated;

-- Ao vivo: o canal "casa:<id do casal>" é privado, só entram os dois.
create function public.couple_of_topic(_topic text) returns uuid language sql immutable set search_path = '' as $$
  select case when _topic ~ '^casa:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then substr(_topic, 6)::uuid end
$$;
revoke all on function public.couple_of_topic(text) from public, anon;
grant execute on function public.couple_of_topic(text) to authenticated;
create policy "couple_house_listen" on realtime.messages for select to authenticated
  using (public.is_couple_member(public.couple_of_topic((select realtime.topic())), (select auth.uid())));
create policy "couple_house_send" on realtime.messages for insert to authenticated
  with check (public.is_couple_member(public.couple_of_topic((select realtime.topic())), (select auth.uid())));
