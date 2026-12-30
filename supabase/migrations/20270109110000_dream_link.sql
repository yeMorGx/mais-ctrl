-- Sonho criado a partir de um produto compartilhado guarda o link da loja, como o desejo já guarda.
alter table public.couple_dreams add column if not exists url text check (url ~* '^https?://' and char_length(url) <= 2000);
notify pgrst, 'reload schema';
