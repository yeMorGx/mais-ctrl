-- O link de +Premium mostra quem enviou: nome e foto do perfil de quem criou o link.
create or replace function public.get_premium_link(p_code text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  l public.premium_links;
  v_name text;
  v_avatar text;
begin
  select * into l from public.premium_links where code = p_code;
  if not found then
    return jsonb_build_object('status', 'invalid');
  end if;
  if not l.active then
    return jsonb_build_object('status', 'disabled');
  end if;
  if l.redeemed_at is not null then
    return jsonb_build_object('status', 'used');
  end if;
  if l.expires_at is not null and l.expires_at < now() then
    return jsonb_build_object('status', 'expired');
  end if;
  select nullif(trim(full_name), ''), nullif(trim(avatar_url), '') into v_name, v_avatar
    from public.profiles where id = l.created_by;
  return jsonb_build_object('status', 'valid', 'days', l.days, 'sender_name', v_name, 'sender_avatar', v_avatar);
end;
$$;
revoke all on function public.get_premium_link(text) from public;
grant execute on function public.get_premium_link(text) to anon, authenticated;
