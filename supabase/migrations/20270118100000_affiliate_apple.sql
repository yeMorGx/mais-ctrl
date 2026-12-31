-- Afiliados: comissão da compra pela Apple, liberação automática e saque sem furo.
alter table public.commissions add column payout_id uuid references public.payout_requests(id) on delete set null;
create index commissions_payout on public.commissions (payout_id) where payout_id is not null;

-- Pedido de saque: um por vez para cada afiliado, com as comissões presas a ele.
create function public.request_affiliate_payout(_user uuid, _pix text) returns public.payout_requests
language plpgsql security definer set search_path = '' as $$
declare a public.affiliates; p public.payout_requests; total int; pix text := btrim(coalesce(_pix, ''));
begin
  if char_length(pix) not between 5 and 140 then raise exception 'Confira a chave PIX'; end if;
  select * into a from public.affiliates where user_id = _user for update;
  if a.id is null then raise exception 'Você ainda não entrou no programa'; end if;
  if a.status <> 'active' then raise exception 'Sua participação no programa está suspensa'; end if;
  perform 1 from public.commissions where affiliate_id = a.id and status = 'available' for update;
  select coalesce(sum(amount_cents), 0) into total from public.commissions where affiliate_id = a.id and status = 'available';
  if total < 5000 then raise exception 'Saldo mínimo de R$ 50 para saque'; end if;
  update public.affiliates set pix_key = pix where id = a.id;
  insert into public.payout_requests (affiliate_id, amount_cents, pix_key, status) values (a.id, total, pix, 'requested') returning * into p;
  update public.commissions set status = 'paid', payout_id = p.id where affiliate_id = a.id and status = 'available';
  return p;
end $$;

-- Saque recusado devolve o saldo.
create function private.return_rejected_payout() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.commissions set status = 'available', payout_id = null where payout_id = new.id and status = 'paid';
  return null;
end $$;
create trigger return_rejected_payout after update of status on public.payout_requests for each row
  when (new.status = 'rejected' and old.status is distinct from 'rejected') execute function private.return_rejected_payout();

-- 20% do que sobra depois da taxa da Apple. A taxa sai de site_settings (apple_fee_percent); sem ela, vale a cheia, de 30%.
create function public.apple_commission(_original text, _transaction text, _price_milli bigint, _currency text, _environment text, _trial boolean, _started_at timestamptz, _expires_at timestamptz, _revoked_at timestamptz)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r public.referrals; a public.affiliates; fee numeric; cents int; tag text := 'apple:' || _transaction; freed timestamptz := now() + interval '14 days'; made uuid;
begin
  -- Dinheiro devolvido desfaz a comissão.
  if _revoked_at is not null then
    update public.commissions set status = 'chargeback' where stripe_invoice_id = tag and status <> 'chargeback';
    return null;
  end if;
  if _environment <> 'Production' or _trial or coalesce(_price_milli, 0) <= 0 or _currency is distinct from 'BRL' then return null; end if;
  select ref.* into r from public.referrals ref join public.apple_subscriptions s on s.user_id = ref.referred_user_id
    where s.original_transaction_id = _original and ref.status <> 'rejected';
  if r.id is null then return null; end if;
  select * into a from public.affiliates where id = r.affiliate_id and status = 'active';
  if a.id is null then return null; end if;
  select case when value ->> 'value' ~ '^[0-9]{1,2}$' then (value ->> 'value')::numeric end into fee from public.site_settings where key = 'apple_fee_percent';
  cents := round(_price_milli / 10.0 * (100 - coalesce(fee, 30)) / 100 * 0.20);
  if cents <= 0 then return null; end if;
  insert into public.commissions (affiliate_id, referral_id, stripe_invoice_id, amount_cents, currency, status, available_at, period_start, period_end)
  values (a.id, r.id, tag, cents, 'brl', 'pending', freed, _started_at, _expires_at)
  on conflict (stripe_invoice_id) do nothing returning id into made;
  if made is null then return null; end if;
  update public.referrals set status = 'approved', approved_at = now() where id = r.id and status = 'pending';
  return jsonb_build_object('user', a.user_id, 'code', a.code, 'cents', cents, 'available_at', freed);
end $$;

-- O cadastro confere o código antes de seguir. Só responde sim ou não.
create function public.affiliate_code_ok(_code text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.affiliates where code = upper(btrim(_code)) and status = 'active');
$$;

revoke all on function public.request_affiliate_payout(uuid, text), public.affiliate_code_ok(text), private.return_rejected_payout(),
  public.apple_commission(text, text, bigint, text, text, boolean, timestamptz, timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.request_affiliate_payout(uuid, text), public.apple_commission(text, text, bigint, text, text, boolean, timestamptz, timestamptz, timestamptz) to service_role;
grant execute on function public.affiliate_code_ok(text) to anon, authenticated;

-- Passados os 14 dias, a comissão fica disponível sozinha.
select cron.schedule('release-commissions', '5 * * * *', 'select public.release_pending_commissions()');
notify pgrst, 'reload schema';
