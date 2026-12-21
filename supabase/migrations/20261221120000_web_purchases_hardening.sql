-- O Supabase dá todos os privilégios a anon e authenticated em tabela nova. Aqui fica só o necessário:
-- a pessoa lê e revoga as chaves dela, mas não cria nem troca o token_hash.
revoke all on public.extension_tokens from anon, authenticated;
grant select, update (revoked_at) on public.extension_tokens to authenticated;
revoke all on public.web_purchases from anon;
alter table public.web_purchases alter column category set default 'Outros';
