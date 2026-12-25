-- Os totais de um afiliado respondiam a qualquer pessoa que soubesse o id, até sem entrar na conta.
-- Só a função affiliate-actions usa esta consulta, com a chave de serviço, e sempre para o id de quem está logado.
revoke execute on function public.get_affiliate_stats(uuid) from public, anon, authenticated;
grant execute on function public.get_affiliate_stats(uuid) to service_role;
