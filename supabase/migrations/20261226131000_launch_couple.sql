-- Lança o Couple: entra na página Novidades e o modal abre uma vez para cada pessoa.
update public.changelog set is_published = true, show_modal = true, published_at = now() where id = '5c1f0000-0000-4000-8000-000000000106' and not is_published;
