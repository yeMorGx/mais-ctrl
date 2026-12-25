-- Novidades: cada linha de changelog vira um lançamento, com capa, partes ilustradas e modal no painel.
alter table public.changelog
  add column if not exists title_en text check (char_length(title_en) <= 60),
  add column if not exists description_en text check (char_length(description_en) <= 400),
  add column if not exists color text not null default 'mint' check (color in ('mint', 'salmon', 'cream', 'wine')),
  add column if not exists cover_url text check (char_length(cover_url) <= 500),
  add column if not exists chapters jsonb not null default '[]' check (jsonb_typeof(chapters) = 'array' and pg_column_size(chapters) < 60000),
  add column if not exists notes jsonb not null default '[]' check (jsonb_typeof(notes) = 'array' and pg_column_size(notes) < 20000),
  add column if not exists show_modal boolean not null default false,
  add column if not exists show_page boolean not null default true,
  add column if not exists audience text not null default 'all' check (audience in ('all', 'free', 'premium', 'couple'));

-- Lançamento agendado só aparece na hora marcada.
drop policy if exists "Anyone can read published changelog" on public.changelog;
create policy "Anyone can read published changelog" on public.changelog for select using (is_published = true and published_at <= now());
revoke all on public.changelog from anon;
grant select on public.changelog to anon;
revoke all on public.changelog_reads from anon;

-- Quantas pessoas viram cada lançamento. Só o admin recebe, e só o total.
create or replace function public.launch_reach() returns table (changelog_id uuid, seen bigint)
language sql stable security definer set search_path = public as $$
  select r.changelog_id, count(*) from public.changelog_reads r where public.has_role(auth.uid(), 'admin') group by r.changelog_id
$$;
revoke all on function public.launch_reach() from public, anon;
grant execute on function public.launch_reach() to authenticated;

-- Imagens das novidades: qualquer um vê, só o admin envia e apaga.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('news', 'news', true, 4194304, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "Admins read news images" on storage.objects;
create policy "Admins read news images" on storage.objects for select to authenticated using (bucket_id = 'news' and public.has_role(auth.uid(), 'admin'));
drop policy if exists "Admins add news images" on storage.objects;
create policy "Admins add news images" on storage.objects for insert to authenticated with check (bucket_id = 'news' and public.has_role(auth.uid(), 'admin'));
drop policy if exists "Admins remove news images" on storage.objects;
create policy "Admins remove news images" on storage.objects for delete to authenticated using (bucket_id = 'news' and public.has_role(auth.uid(), 'admin'));
