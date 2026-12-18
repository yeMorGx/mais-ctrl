-- Site da assinatura (só o domínio, ex.: elevenlabs.io): usado para achar a logo quando o nome não basta.
alter table public.subscriptions add column if not exists website text;
alter table public.subscriptions drop constraint if exists subscriptions_website_len;
alter table public.subscriptions add constraint subscriptions_website_len check (website is null or char_length(website) <= 253);
