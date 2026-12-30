-- O plano da conta só é gravado pelo servidor e pelos administradores.
-- A regra antiga deixava a própria pessoa mudar a situação e a validade do plano dela.
-- Aplicar só depois de publicar check-subscription com a chave de serviço.
drop policy if exists "Users can update only non-plan fields" on public.user_subscriptions;
