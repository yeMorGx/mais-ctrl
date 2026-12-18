-- "Paguei só para testar": a pessoa quer cancelar antes da próxima cobrança (o lembrete avisa para cancelar).
alter table public.subscriptions add column if not exists plan_to_cancel boolean not null default false;
-- Valor das próximas cobranças quando muda (ex.: entrou na promoção e depois vem o preço cheio). null = mesmo valor.
alter table public.subscriptions add column if not exists next_value numeric(10,2);
alter table public.subscriptions drop constraint if exists subscriptions_next_value_positive;
alter table public.subscriptions add constraint subscriptions_next_value_positive check (next_value is null or next_value > 0);
