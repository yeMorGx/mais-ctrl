# Meu negócio: espaço para MEI e dono de empresa pequena

Situação: telas aprovadas pelo Gabriel em 26/12/2026.
Telas: https://claude.ai/artifact/4E36tXyy2gvo9zDeZLoNd2 (privado do Gabriel; dados de exemplo).

## Para que serve
Quem tem negócio próprio mistura o dinheiro da empresa com o pessoal: 61% dos pequenos negócios pagam conta da empresa pela conta pessoal (Sebrae). O espaço responde a três perguntas: quanto dá para retirar hoje, quem deve, e se o MEI vai passar do teto.

É a primeira versão do +Ctrl para empresas. Nesta etapa só o dono usa. Equipe, permissões, acesso do contador e reembolso são a etapa 2, com desenho próprio.

## Caminhos avaliados
1. **Um terceiro espaço dentro do +Ctrl, com tabelas próprias (escolhido).** Reaproveita login, menu, demonstração e a renda do Meu espaço. O dinheiro do negócio nunca se soma ao pessoal por engano.
2. Marcar "é do negócio" nas contas e assinaturas que já existem. Menos tabelas, mas toda soma do Meu espaço teria que excluir o negócio, em dezenas de arquivos.
3. Um produto separado. Exigiria outro login e perderia a ligação entre a retirada e a renda pessoal, que é o diferencial.

## Regras de dinheiro
- **Caixa** = saldo informado no cadastro + recebido − pago − retiradas − o que o negócio pagou por você − acertos já feitos. Só conta o que aconteceu a partir da data do saldo.
- **Dá para retirar** = caixa − contas em aberto até o limite − reserva − o que o negócio te deve. Nunca aparece negativo: quando falta, a tela diz quanto falta.
- **Limite das contas:** último dia do mês ou hoje + 7 dias, o que vier depois. Sem isso, no dia 30 as contas do dia 1º sumiriam do cálculo. Conta atrasada sempre entra.
- O que os clientes ainda vão pagar não entra no valor para retirar.
- **Conta errada:** se você pagou pelo negócio, ele te deve; se ele pagou por você, desconta. O acerto junta tudo em um valor só.
- **Teto do MEI:** R$ 81.000 em 2026, R$ 110.000 em 2027, R$ 140.000 a partir de 2028 (LC 238/2026). No ano da abertura é proporcional aos meses, contando o de abertura.
- **Previsão do teto:** média dos 3 últimos meses fechados. O mês atual vale o maior entre a média e o que já entrou. Com menos de 3 meses fechados não há previsão, e a tela diz isso. Os meses informados no cadastro contam.
- **Faturamento:** conta na data em que o cliente paga. O sistema também guarda a data da venda, para trocar a regra em um lugar só se o contador disser que é pela venda.
- **Retirada vira renda** no Meu espaço, no mês em que foi feita. Quem já cadastrou esse dinheiro como renda marca "É o mesmo dinheiro da minha renda" e ele não soma duas vezes.

## Telas
| Tela | Endereço | O que tem |
|---|---|---|
| Visão geral | `/negocio` | valor para retirar, barra do caixa, teto, atrasados, o que entra e sai, conta errada, contador |
| A receber | `/negocio/receber` | total, atrasados, por mês, Cobrar, Recebi, mensagem pronta, últimos recebidos |
| A pagar | `/negocio/pagar` | em aberto, contas fixas e assinaturas, o que já saiu |
| Retirada | `/negocio/retirada` | os dois bolsos, valor, conta errada, histórico |
| Teto do MEI | `/negocio/teto` | gráfico do ano, previsão, quanto dá por mês, teto por ano |
| Contador | `/negocio/contador` | resumo do mês, PDF, planilha, comprovantes, meses enviados |
| Cadastro | `/negocio/cadastro` | nome, tipo, abertura, saldo e data, reserva, faturado em cada mês do ano antes do +Ctrl (opcional) |

O Cadastro não foi desenhado: segue o padrão de começo do +Driver. Quem não é MEI não vê o Teto. No celular a barra tem Início, A receber, Retirada, Teto e Mais; sem o Teto, entra A pagar.

## Visual
Paleta escura da plataforma, destaque verde #1FD18A, âmbar só para aviso, nada de roxo. Coral continua só no Couple. Valores grandes em Instrument Serif, títulos em Outfit, texto em Geist.

## O que o +Ctrl não faz aqui
Não transfere dinheiro, não envia cobrança e não manda nada ao contador sozinho: monta o texto ou o arquivo e a pessoa envia. Ficam de fora: nota fiscal, estoque, folha, boleto e ligação com banco.

## Quem vê
Só administradores no começo. Depois 5 a 10 donos de negócio de verdade, e então todos. Preço e plano serão decididos antes de abrir para todos; nesta etapa não há cobrança.

## Privacidade
Dados e comprovantes só o dono abre. Entram em "Exportar seus dados" e somem com a exclusão da conta, inclusive os arquivos.

## A confirmar com um contador antes de abrir para todos
1. O faturamento do MEI conta pela venda ou pelo recebimento?
2. O teto proporcional no ano da abertura segue valendo com os valores novos?
3. O que dizer a quem vai passar do teto. Até lá a tela só manda falar com o contador.
