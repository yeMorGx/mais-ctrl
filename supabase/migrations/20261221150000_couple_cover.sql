-- +2: foto de capa do casal. O arquivo fica em um espaço privado: só os dois abrem, por link que expira.
alter table public.couples add column if not exists cover_path text check (char_length(cover_path) <= 200);
alter table public.couples add column if not exists cover_y smallint not null default 50 check (cover_y between 0 and 100);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('couple-covers', 'couple-covers', false, 3145728, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Caminho: <id do casal>/<arquivo>.jpg
drop policy if exists "Couple members read cover" on storage.objects;
create policy "Couple members read cover" on storage.objects for select to authenticated
  using (bucket_id = 'couple-covers' and exists (select 1 from public.couples c
    where c.id::text = (storage.foldername(name))[1] and c.status = 'active' and auth.uid() in (c.owner_id, c.partner_id)));
drop policy if exists "Couple members add cover" on storage.objects;
create policy "Couple members add cover" on storage.objects for insert to authenticated
  with check (bucket_id = 'couple-covers' and exists (select 1 from public.couples c
    where c.id::text = (storage.foldername(name))[1] and c.status = 'active' and auth.uid() in (c.owner_id, c.partner_id)));
drop policy if exists "Couple members remove cover" on storage.objects;
create policy "Couple members remove cover" on storage.objects for delete to authenticated
  using (bucket_id = 'couple-covers' and exists (select 1 from public.couples c
    where c.id::text = (storage.foldername(name))[1] and c.status = 'active' and auth.uid() in (c.owner_id, c.partner_id)));
