-- +Share: cada pessoa diz que pagou a sua parte, com comprovante se quiser, e quem é dono confirma.
alter table public.shared_payments add column receipt_path text check (char_length(receipt_path) <= 200), add column confirmed_at timestamptz;
-- O que já estava marcado continua valendo como pago.
update public.shared_payments set confirmed_at = paid_at;

create function private.share_owner(_sub uuid) returns uuid language sql stable security definer set search_path = public as $$
  select user_id from shared_subscriptions where id = _sub
$$;
revoke all on function private.share_owner(uuid) from public, anon;
grant execute on function private.share_owner(uuid) to authenticated;

-- Marcado pelo dono já nasce confirmado; marcado pela própria pessoa espera por ele.
create function private.guard_share_payment() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated') then
    new.paid_at := now();
    new.confirmed_at := case when private.share_owner(new.shared_subscription_id) = auth.uid() then now() end;
    if new.receipt_path is not null and new.receipt_path not like new.shared_subscription_id || '/' || new.partner_id || '/%' then
      raise exception 'Comprovante de outra divisão' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
revoke all on function private.guard_share_payment() from public, anon, authenticated;
create trigger guard_share_payment before insert on public.shared_payments for each row execute function private.guard_share_payment();

-- Depois de confirmado, só o dono desfaz.
drop policy shared_payments_drop on public.shared_payments;
create policy shared_payments_drop on public.shared_payments for delete to authenticated using (
  private.shared_payment_mine(shared_subscription_id, partner_id) and (confirmed_at is null or private.share_owner(shared_subscription_id) = (select auth.uid())));

create function public.confirm_share_payment(p_partner uuid, p_month date) returns void language plpgsql security definer set search_path = public as $$
begin
  update shared_payments set confirmed_at = coalesce(confirmed_at, now())
    where partner_id = p_partner and month = p_month and private.share_owner(shared_subscription_id) = auth.uid();
  if not found then raise exception 'Este pagamento não está mais aqui' using errcode = 'P0001'; end if;
end $$;
revoke all on function public.confirm_share_payment(uuid, date) from public, anon;
grant execute on function public.confirm_share_payment(uuid, date) to authenticated;

-- Avisos: a pessoa marcou, o dono confirmou ou disse que não recebeu, e todo mundo pagou.
create function private.share_payment_news() returns trigger language plpgsql security definer set search_path = public as $$
declare _r shared_payments := coalesce(new, old); _s shared_subscriptions; _p shared_subscription_partners; _stamp text;
begin
  select * into _s from shared_subscriptions where id = _r.shared_subscription_id;
  select * into _p from shared_subscription_partners where id = _r.partner_id;
  if _s.id is null or _p.id is null then return null; end if;
  _stamp := _r.partner_id || ':' || _r.month || ':' || extract(epoch from _r.paid_at)::bigint;
  if tg_op = 'DELETE' then
    if old.confirmed_at is null and auth.uid() = _s.user_id then
      perform private.user_tell(_p.user_id, 'sh_no', 'no:' || _stamp, jsonb_build_object('name', _s.name));
    end if;
    return null;
  end if;
  if tg_op = 'INSERT' and new.confirmed_at is null then
    perform private.user_tell(_s.user_id, 'sh_paid', 'paid:' || _stamp, jsonb_build_object('name', _s.name, 'who', split_part(_p.name, ' ', 1), 'check', true));
  end if;
  if tg_op = 'UPDATE' and old.confirmed_at is null and new.confirmed_at is not null then
    perform private.user_tell(_p.user_id, 'sh_ok', 'ok:' || _stamp, jsonb_build_object('name', _s.name));
  end if;
  if new.confirmed_at is not null and not exists (select 1 from shared_subscription_partners p where p.shared_subscription_id = _s.id and p.user_id is distinct from _s.user_id and p.status = 'active'
    and not exists (select 1 from shared_payments m where m.partner_id = p.id and m.month = new.month and m.confirmed_at is not null)) then
    perform private.user_tell(_s.user_id, 'sh_all', 'all:' || _s.id || ':' || new.month, jsonb_build_object('name', _s.name));
  end if;
  return null;
exception when others then
  -- Um aviso que falha nunca impede a pessoa de salvar.
  raise warning 'share_payment_news: %', sqlerrm;
  return null;
end $$;
revoke all on function private.share_payment_news() from public, anon, authenticated;
drop trigger user_news_paid on public.shared_payments;
create trigger user_news_paid after insert or update of confirmed_at or delete on public.shared_payments for each row execute function private.share_payment_news();

-- Comprovantes: <divisão>/<parte>/<arquivo>. Só quem pagou e o dono abrem.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('share-receipts', 'share-receipts', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create function private.share_receipt(_name text, _what text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from shared_subscription_partners p join shared_subscriptions s on s.id = p.shared_subscription_id
    where _name like s.id || '/' || p.id || '/%' and case _what
      when 'add' then p.user_id = auth.uid() and p.status = 'active'
      when 'read' then auth.uid() in (p.user_id, s.user_id)
      else auth.uid() in (p.user_id, s.user_id) and not exists (select 1 from shared_payments m where m.receipt_path = _name and m.confirmed_at is not null) end)
$$;
revoke all on function private.share_receipt(text, text) from public, anon;
grant execute on function private.share_receipt(text, text) to authenticated;
create policy "Share members read receipts" on storage.objects for select to authenticated using (bucket_id = 'share-receipts' and private.share_receipt(name, 'read'));
create policy "Share members add receipts" on storage.objects for insert to authenticated with check (bucket_id = 'share-receipts' and private.share_receipt(name, 'add'));
create policy "Share members remove receipts" on storage.objects for delete to authenticated using (bucket_id = 'share-receipts' and private.share_receipt(name, 'remove'));
notify pgrst, 'reload schema';
