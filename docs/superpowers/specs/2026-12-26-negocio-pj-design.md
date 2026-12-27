# Negócio para quem trabalha PJ

Situação: telas aprovadas pelo Gabriel em 26/12/2026 ("sim").
Telas: https://claude.ai/artifact/4E36tXyy2gvo9zDeZLoNd2#page-pj (privado do Gabriel; dados de exemplo).

## Para que serve
Quem presta serviço por CNPJ para uma ou poucas empresas recebe uma nota cheia e acha que ela toda é renda. O espaço responde: quanto da nota é da pessoa, até quando a renda está garantida, quantos dias de folga já estão pagos, quanto de imposto sai e o que faz ele subir.

## Caminhos avaliados
1. **Um terceiro tipo no Cadastro do Negócio (escolhido).** `kind = 'pj'` troca o menu. A pagar, Retirada, A receber e Contador são os mesmos do MEI.
2. Um espaço separado. Repetiria caixa, contas e retiradas.
3. Só um simulador, sem dados guardados. Não avisaria de contrato acabando nem de imposto subindo.

## Telas
| Tela | Endereço |
|---|---|
| Visão geral (a nota rasgada) | `/negocio` |
| Contratos | `/negocio/contratos` |
| Férias e 13º | `/negocio/ferias` |
| Imposto | `/negocio/imposto` |
| PJ ou CLT | `/negocio/pj-ou-clt` |

A receber continua no menu, porque nota avulsa e atraso precisam de um lugar (não estava no desenho). Na barra do celular: Início, Contratos, Férias, Imposto e Mais.

## Regras de dinheiro
- **Faturamento do PJ** conta pela data da nota (`sold_on`), não do pagamento: o regime de caixa do Simples acaba em 01/01/2027. Nota emitida antes do +Ctrl já está nos meses do cadastro e não soma de novo.
- **Fator R** = pró-labore ÷ faturamento em 12 meses. Com 28% ou mais, Anexo III; abaixo, Anexo V. Alíquota efetiva = (receita × nominal − dedução) ÷ receita.
- **Janela:** a partir da apuração de janeiro de 2027, os 12 meses terminam dois meses antes; até dezembro de 2026, um mês antes. Vale para receita e folha.
- **Empresa nova:** nos dois primeiros meses, 6%. Do 3º ao 13º, média dos meses que contam vezes 12.
- **Outro regime:** a pessoa digita a alíquota que o contador passou e não há fator R.
- **INSS do sócio:** 11% do pró-labore, até o teto de 2026 (R$ 8.475,55). Acima de R$ 5.000,00 de pró-labore entra o Imposto de Renda, pelas tabelas de 2026.
- **Vencimentos:** DAS no dia 20 do mês seguinte, ou no próximo dia útil. INSS no dia 20, ou no dia útil anterior. Os dois aparecem sozinhos em A pagar.
- **É seu** = o que sobra se 11 notas por ano pagarem 12 meses, o 13º e o mês de férias. Com V = nota − imposto, K = INSS + contas da empresa e q = parte da renda com férias pagas pelo cliente: seu = ((11 + q)V − 12K) ÷ 13.
- **Guardado** para férias e 13º continua no caixa, mas sai do valor livre para retirar. O imposto das notas já recebidas também.
- **PJ ou CLT:** CLT soma líquido, 13º, um terço de férias, FGTS e benefícios. PJ soma 11 notas no ano, com o menor pró-labore que mantém os 6%.

## A confirmar com um contador antes de abrir para todos
Janela e empresa nova em 2027; datas do INSS; isenção até R$ 5 mil no pró-labore; os 10% sobre lucro acima de R$ 50 mil por mês para quem é do Simples; tabelas de INSS e Imposto de Renda de 2027.

## Quem vê
Só administradores, como o resto do Negócio.

## Tarefas
1. `src/lib/pjTax.ts`: tabelas, INSS, IR e comparador, com testes.
2. `src/lib/businessPj.ts`: faturamento por nota, fator R, contas de imposto, divisão da nota, férias, contratos, com testes. `openBills` e `withdrawable` passam a usar.
3. Migração `20270103100000_business_pj.sql`, leitura e gravação, exemplo PJ, exportação.
4. Cadastro, menu, busca e botão Novo.
5. As cinco telas.
6. Inglês, conferência no build e revisão.
