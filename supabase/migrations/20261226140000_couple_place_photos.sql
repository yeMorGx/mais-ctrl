-- Foto dos lugares do casal. Vem do Google quando o lugar sai das sugestões, ou do aparelho de quem marcou.
-- Guarda o caminho no balde couple-covers. O endereço do Google vale só até o site copiar a foto para lá.
alter table public.couple_places add column if not exists image_path text;
alter table public.couple_places drop constraint if exists couple_places_image_path_check;
alter table public.couple_places add constraint couple_places_image_path_check check (
  (char_length(image_path) <= 200 and starts_with(image_path, couple_id::text || '/') and position('..' in image_path) = 0)
  or (char_length(image_path) <= 2000 and image_path ~ '^https://[a-z0-9-]+\.(googleusercontent|ggpht)\.com/')
);

-- Quem já salvou uma sugestão recupera a foto dela, enquanto a busca da semana existe.
update public.couple_places p set image_path = f.photo
from (
  select distinct on (i->>'url') i->>'url' as url, i->>'photo' as photo
  from public.place_suggestions s, jsonb_array_elements(s.items) i
  where i->>'photo' ~ '^https://[a-z0-9-]+\.(googleusercontent|ggpht)\.com/' and char_length(i->>'photo') <= 2000
  order by i->>'url', s.day desc
) f
where p.image_path is null and p.url = f.url;
