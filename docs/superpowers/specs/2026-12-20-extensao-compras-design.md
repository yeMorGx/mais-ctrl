# Extensão do Chrome: registrar compras no +Ctrl

Data: 2026-12-20. Status: aguardando aprovação.

## Intenção

Quem usa o +Ctrl compra e assina serviços em dezenas de sites. Hoje precisa lembrar e digitar cada um.
A extensão percebe a compra e pergunta: "Registrar esta compra no +Ctrl?". Só envia se a pessoa aceitar.
No site, uma área própria mostra as compras do mês e, no fim dele, um resumo com insights.

## Objetivos

- Detectar a página de "pedido confirmado" nas lojas da lista e oferecer o registro.
- Compra avulsa vira linha em `web_purchases`. Assinatura também pode virar linha em `subscriptions`.
- Área "Compras online" no painel: lista, resumo do mês por loja e categoria, adicionar à mão, apagar.
- Conectar e revogar a extensão pelo painel.

## Não objetivos

- Registro automático ou silencioso. Nada sai do navegador antes do clique em "Registrar".
- Ler e-mail, extrato ou qualquer página fora das lojas da lista.
- Firefox, Safari e iPhone. Chrome e Edge (mesma base) apenas.
- Lojas além da primeira lista (Mercado Livre, Amazon, Shopee, Netflix, Spotify).
- Publicar na Chrome Web Store (a primeira versão é instalada em modo desenvolvedor).

## Anti-objetivos (seria fracasso mesmo funcionando)

- Gravar compra errada ou duplicada sem a pessoa perceber.
- Coletar dado sensível: número de cartão, CPF, endereço, senha, conteúdo da página.
- A extensão ter poder demais: a chave dela só registra compras, e a pessoa pode revogar.

## Abordagens consideradas

1. Reaproveitar `bank_transactions`. Resumo mensal pronto, mas duplica a compra se a pessoa também importar o extrato do banco, e cruzar as duas é difícil de acertar.
2. **Tabela nova `web_purchases` (escolhida).** Fontes separadas, sem duplicidade com o extrato; resumo e insights próprios.
3. Extensão usando o login completo da pessoa. Mais simples, mas qualquer falha na extensão exporia a conta inteira. Descartada pela chave revogável.

## Desenho

### Banco (migração nova)

`web_purchases`: `id`, `user_id`, `store` (nome), `store_domain`, `item`, `amount` (numeric, positivo), `currency` (padrão BRL), `purchased_on` (date), `kind` (`purchase` ou `subscription`), `billing_cycle` (`monthly`, `yearly` ou nulo), `category` (mesma função `categorize` do Extrato), `url` (só endereço e caminho, sem parâmetros), `subscription_id` (nulo ou id em `subscriptions`), `source` (`extension` ou `manual`), `hash`, `created_at`. Único por `(user_id, hash)`. O hash vem do número do pedido, quando a loja mostra, ou de loja + item + valor + data. RLS: a pessoa lê, altera e apaga só as suas. Inserção da extensão é pela função.

`extension_tokens`: `id`, `user_id`, `token_hash` (SHA-256; o token em si nunca fica guardado), `label`, `created_at`, `last_used_at`, `revoked_at`. RLS: a pessoa lê e revoga os seus.

### Funções (Supabase Edge Functions)

- `extension-connect` (exige login): cria o token, devolve uma única vez, em texto.
- `extension-register` (`verify_jwt = false`, autentica pelo token): confere o hash, rejeita revogado, valida os campos (valor positivo e limitado, texto cortado, domínio na lista), limita a frequência por token e grava com a chave de serviço. Responde "já registrada" quando o hash repete.

### Extensão (Manifest V3, pasta `extension/` no repositório)

- Permissões só para os domínios das lojas da lista e para o domínio do +Ctrl. Nada de `<all_urls>`.
- Um adaptador por loja: reconhece a página de confirmação pelo endereço e lê loja, item, valor e data. Se não achar o valor com certeza, não mostra o aviso.
- Aviso em um cartão na própria página (Shadow DOM) com loja, item e valor, e três botões: Registrar, Agora não, Nunca neste site. A pessoa pode corrigir o valor e a categoria antes de registrar.
- Ligação: página `/extensao` do painel mostra "Conectar extensão". O script da extensão no domínio do +Ctrl recebe o token e o guarda em `chrome.storage.local`. O painel lista as extensões conectadas com botão Revogar.
- Sem conexão ou com token revogado, o aviso pede para conectar. Nada é enviado.

### Painel

Tela nova "Compras online" no menu (chave `purchases`, ao lado do Extrato): total do mês, por loja e por categoria, lista com apagar, botão de adicionar à mão e área de conexão da extensão. A Política de Privacidade ganha um parágrafo sobre a extensão.

### Insights de fim de mês (fase 3)

Resumo do mês: total, maior compra, lojas que mais pesaram, assinaturas novas, comparação com o mês anterior. Regras simples sobre os dados, sem IA. Aparece na tela e entra como aviso do painel.

## Fases

1. Migração, as duas funções, tela "Compras online" com cadastro manual e conexão.
2. Extensão com as 5 lojas, aviso de confirmação, ligação com a conta.
3. Insights de fim de mês.

## Decisões (para você conferir)

- Nome da extensão: "+Ctrl Extension" (escolhido por você; escrito assim, igual à marca +Ctrl).
- Compra em outra moeda: a primeira versão só registra se a moeda for real (R$).
- Assinatura detectada: o aviso oferece também criar a assinatura em `subscriptions`, já com valor e ciclo.
- Sem serviço worker ou rastreio na extensão: ela só atua na hora da página de confirmação.

## Risco conhecido

Cada loja muda o site de tempos em tempos e o adaptador dela quebra. Por isso a extensão fica em silêncio quando não tem certeza, e o cadastro manual existe como saída.
