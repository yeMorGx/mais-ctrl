# Novidades: modal, página e editor no admin

Aprovado em 25/12/2026, a partir de um protótipo navegável.

## Para que serve
Anunciar cada lançamento do +Ctrl com imagem e passo a passo, e deixar o Gabriel lançar tudo pelo admin, sem código.

## Como funciona
- **Lançamento**: nome, versão, frase, cor, capa, partes ("o que chegou") e lista curta de mudanças. Cada parte tem uma imagem, um botão que abre a tela e até 6 passos marcados na imagem.
- **Modal**: abre no painel, uma vez por pessoa, só com o lançamento mais novo que serve para ela. Conta criada depois do lançamento não vê. Vem antes do aviso de 1 ano grátis, e os dois nunca aparecem na mesma visita.
- **Página `/changelog`**: todos os lançamentos, com índice e link próprio (`#nome`). Tocar no passo leva a imagem até o ponto.
- **Admin, aba Novidades**: editor com prévia, teste em tela cheia, agendamento, público (todos, grátis, Premium, Couple), quantas pessoas viram.
- **Inglês**: opcional. Sem ele, aparece o português.

## Caminhos considerados
1. **Ampliar a tabela `changelog`** (escolhido): endereço, permissões e registro de leitura já existem. As partes ficam em uma coluna JSON, porque são sempre lidas e salvas juntas.
2. Tabelas separadas para partes e passos: mais consultas e regras de acesso, sem ganho para poucos lançamentos.
3. Textos no código: cada anúncio exigiria uma publicação. Não atende ao pedido.

## Fora do escopo
E-mail de novidades, reações e tradução automática.
