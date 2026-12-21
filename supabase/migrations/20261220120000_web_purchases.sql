-- Compras online registradas pela pessoa: pela +Ctrl Extension (depois do clique em "Registrar") ou à mão.
create table if not exists public.web_purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  store text not null,
  store_domain text,
  item text not null,
  amount numeric(14,2) not null check (amount > 0),
  currency text not null default 'BRL',
  purchased_on date not null,
  kind text not null default 'purchase' check (kind in ('purchase', 'subscription')),
  billing_cycle text check (billing_cycle in ('monthly', 'yearly')),
  category text not null default 'Other',
  url text,                                          -- sem parâmetros
  source text not null default 'manual' check (source in ('extension', 'manual')),
  hash text not null,                                -- impede registrar a mesma compra duas vezes
  created_at timestamptz not null default now(),
  unique (user_id, hash)
);
create index if not exists web_purchases_user_date_idx on public.web_purchases (user_id, purchased_on desc);
grant select, insert, update, delete on public.web_purchases to authenticated;
grant all on public.web_purchases to service_role;
alter table public.web_purchases enable row level security;
drop policy if exists "web_purchases_own" on public.web_purchases;
create policy "web_purchases_own" on public.web_purchases for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Chave da +Ctrl Extension. Só o SHA-256 fica guardado; a chave em si aparece uma vez, na hora de conectar.
create table if not exists public.extension_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  token_hash text not null unique,
  label text not null default 'Chrome',
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);
create index if not exists extension_tokens_user_idx on public.extension_tokens (user_id);
-- A pessoa só lê e revoga as suas; quem cria a chave é a função extension-connect.
grant select, update (revoked_at) on public.extension_tokens to authenticated;
grant all on public.extension_tokens to service_role;
alter table public.extension_tokens enable row level security;
drop policy if exists "extension_tokens_select_own" on public.extension_tokens;
create policy "extension_tokens_select_own" on public.extension_tokens for select to authenticated
  using (user_id = auth.uid());
drop policy if exists "extension_tokens_revoke_own" on public.extension_tokens;
create policy "extension_tokens_revoke_own" on public.extension_tokens for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
