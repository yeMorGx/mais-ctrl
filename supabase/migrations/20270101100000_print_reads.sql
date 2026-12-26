-- Print do dia no +Driver: conta as leituras de cada pessoa por dia (o print em si não é guardado) e marca o ganho que veio do print.
create table if not exists public.driver_print_reads (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  count integer not null default 0 check (count >= 0),
  primary key (user_id, day)
);
alter table public.driver_print_reads enable row level security;
-- Só o servidor usa: sem acesso para o site, ninguém zera o próprio limite.
revoke all on public.driver_print_reads from public, anon, authenticated;
grant all on public.driver_print_reads to service_role;

-- Reserva uma leitura. Devolve falso quando o limite do dia acabou, mesmo com pedidos ao mesmo tempo.
create or replace function public.claim_print_read(_user_id uuid, _day date, _cap integer) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare
  v_count integer;
begin
  if _cap < 1 then return false; end if;
  delete from public.driver_print_reads where user_id = _user_id and day < _day - 7;
  insert into public.driver_print_reads as r (user_id, day, count) values (_user_id, _day, 1)
  on conflict (user_id, day) do update set count = r.count + 1 where r.count < _cap
  returning r.count into v_count;
  return v_count is not null;
end $$;

-- Devolve a leitura quando a IA não respondeu.
create or replace function public.return_print_read(_user_id uuid, _day date) returns void
language sql security invoker set search_path = '' as $$
  update public.driver_print_reads set count = count - 1 where user_id = _user_id and day = _day and count > 0;
$$;
revoke all on function public.claim_print_read(uuid, date, integer), public.return_print_read(uuid, date) from public, anon, authenticated;
grant execute on function public.claim_print_read(uuid, date, integer), public.return_print_read(uuid, date) to service_role;

-- Igual à anterior, agora gravando se o ganho foi digitado ou veio do print. O site antigo não manda "entry" e continua funcionando.
create or replace function public.save_driver_day(_day jsonb, _earnings jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_id uuid;
begin
  if jsonb_typeof(_earnings) is distinct from 'array' or jsonb_array_length(_earnings) not between 1 and 20 then
    raise exception 'O dia precisa de 1 a 20 ganhos';
  end if;
  insert into public.driver_days as d (user_id, work_date, km, minutes, fuel, fuel_price, fuel_typed, km_per_liter)
  values (auth.uid(), (_day->>'work_date')::date, (_day->>'km')::numeric, (_day->>'minutes')::integer, _day->>'fuel',
          (_day->>'fuel_price')::numeric, coalesce((_day->>'fuel_typed')::boolean, false), (_day->>'km_per_liter')::numeric)
  on conflict (user_id, work_date) do update set
    km = excluded.km, minutes = excluded.minutes, fuel = excluded.fuel, fuel_price = excluded.fuel_price,
    fuel_typed = excluded.fuel_typed, km_per_liter = excluded.km_per_liter, updated_at = now()
  returning d.id into v_id;
  delete from public.driver_earnings where day_id = v_id;
  insert into public.driver_earnings (user_id, day_id, source, label, kind, amount, base, units, unit_price, received_on, entry)
  select auth.uid(), v_id, e->>'source', nullif(btrim(e->>'label'), ''), e->>'kind', (e->>'amount')::numeric, (e->>'base')::numeric,
         (e->>'units')::integer, (e->>'unit_price')::numeric, (e->>'received_on')::date,
         case when e->>'entry' = 'print' then 'print' else 'typed' end
  from jsonb_array_elements(_earnings) e;
  return v_id;
end $$;
revoke all on function public.save_driver_day(jsonb, jsonb) from public, anon;
grant execute on function public.save_driver_day(jsonb, jsonb) to authenticated;
