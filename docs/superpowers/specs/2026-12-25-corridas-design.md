# Corridas e entregas: ganhos de motorista de app, entregador e motoboy

Situação: aprovado pelo Gabriel em 25/12/2026, com um pedido: servir também para quem entrega encomenda (Mercado Livre, Shopee) e para motoboy de loja.

## Para que serve
Mostrar a quem roda quanto sobrou de verdade depois do combustível e dos gastos, e ajudar a decidir se uma corrida compensa. Hoje a renda do +Ctrl só aceita pagamento em dia fixo do mês, o que não serve para quem recebe todo dia, de vários apps.

## Decisões do Gabriel
- Entram os dois modos: o semáforo na tela e o print do dia.
- Antes de ligar o semáforo, a pessoa vê um aviso: a Uber pode desativar a conta, o motivo, e a outra opção.
- Pesquisar os concorrentes e fazer melhor. Usar o preço da gasolina por API.
- Nada de roxo. Destaque verde #1FD18A. Textos concretos, sem frase de efeito.

## Para quem
| Trabalho | Como recebe | O que muda na tela |
|---|---|---|
| Passageiro (Uber, 99, inDrive) | valor por corrida, no app | total do dia por app |
| Comida (iFood, Rappi, 99Food) | valor por entrega, no app | total do dia por app |
| Encomenda (Mercado Livre, Shopee, Amazon, Loggi, Lalamove) | por rota, por pacote ou diária; muitas vezes cai dias depois | valor da rota **ou** pacotes × valor; fica em "A receber" até cair |
| Motoboy de loja | diária mais uma taxa por entrega, combinada com cada loja | diária + entregas × taxa, com o nome da loja; também fica em "A receber" |

As fontes sobre valores e datas de pagamento divergem e nenhuma é oficial. Por isso a tela não sugere valor nem prazo: a pessoa digita, e o +Ctrl repete na próxima vez o que ela usou por último.
Uma pessoa pode juntar vários trabalhos no mesmo dia.

## O que será feito

### 1. Tela Corridas e entregas (site e app, inclusive iPhone)
Fica no menu Dinheiro, em `/corridas`. Só aparece para quem ligar a função. No lançamento, só para admin.

- **Começo:** em que trabalha, tipo de veículo (carro, moto, bicicleta), quantos km faz por litro, combustível, cidade e de onde vem o dinheiro. Bicicleta não pede combustível. O que a pessoa pular pode ser preenchido depois.
- **Fechar o dia:** ganho por app, horas e km. Pode digitar ou mandar um ou mais prints dos ganhos. A IA preenche, a pessoa confere e só então salva. O print não é guardado.
- **Hoje:** quanto sobrou, valor por hora, valor por km e em que km a gasolina foi paga.
- **A receber:** o que já foi trabalhado e ainda não caiu, por empresa ou loja. Um toque em "Recebi" marca tudo daquela empresa.
- **Gastos do trabalho:** manutenção, óleo, pneu, lavagem, aluguel do veículo, pedágio, alimentação, ajudante, desconto ou multa (pacote extraviado, por exemplo), outros.
- **Mês:** quanto falta para as contas do mês e quantos dias de trabalho isso dá na média da pessoa; dia da semana que mais rende por hora.
- **Postos:** os mais baratos da pesquisa da ANP na cidade, com endereço e data da coleta.

### 2. App "+Ctrl Corridas" (só Android, na Google Play)
Mesma conta do +Ctrl. Lê a corrida que aparece na tela da Uber, da 99 e do iFood e mostra um cartão por cima.

- Verde, amarelo ou vermelho conforme o mínimo por km e por hora que a pessoa definiu. A cor vem sempre com a palavra: "Compensa", "No limite", "Não compensa".
- Mostra o que sobra depois do combustível, por km e por hora. Pode falar o resultado em voz alta.
- **Só lê.** Nunca aceita, recusa ou toca na tela por conta própria.
- A leitura é feita no celular e só quando um dos três apps está aberto. Endereço, nome e foto de passageiro não são lidos para o histórico nem enviados.
- Funciona sem internet, com o último preço de combustível e as últimas regras baixadas.
- As regras de leitura de cada app ficam no servidor. Quando a Uber mudar a tela, a regra é corrigida sem nova versão na loja. São só dados (textos e posições a procurar), nunca código.
- Se a leitura falhar, o cartão não aparece e o app avisa que não conseguiu ler. Nunca mostra um valor adivinhado.

## Aviso de risco
Aparece antes do pedido de permissão do Android e fica acessível nas configurações. Lado a lado, as duas opções:

- **Print do dia (opção em destaque):** "Não lê a tela nem encosta no app da Uber. Você manda o print dos ganhos no fim do dia."
- **Semáforo na tela:** "Mostra na hora se a corrida compensa."

Texto do risco:
> **A Uber pode desativar a sua conta.** Para calcular a corrida na hora, o app lê o que aparece na tela da Uber. A Uber é contra esse tipo de app e já foi à Justiça por isso. Há relatos de motoristas avisados de que poderiam perder a conta. O nosso app só lê: não aceita, não recusa e não toca em nada. Isso não garante que a Uber não vá agir. A 99 e o iFood também podem ter regras contra isso.

A pessoa marca "Entendi que posso perder a conta" para liberar o botão. Guardamos a data e a versão do texto aceito. Se o texto mudar, perguntamos de novo.

O aviso não diz que o semáforo é seguro ou "sem perigo": não há como garantir isso. A tela seguinte cumpre a exigência da Google Play: explica quais dados são lidos e para quê, e pede um segundo "sim".

## Contas
- Combustível do dia = km ÷ km por litro × preço do litro.
- Sobra = ganhos − combustível − gastos do trabalho.
- Km em que a gasolina foi paga = km do dia × (combustível ÷ ganhos). Se o combustível passar dos ganhos, a tela diz que o dia não pagou a gasolina.
- Corrida: usa o km até o passageiro mais o km da viagem, e o tempo dos dois trechos.
- O preço e o km por litro usados ficam gravados no dia. Mudar o cadastro depois não altera dias antigos.
- Turno que passa da meia-noite conta no dia em que começou.
- Sem km ou horas, a tela esconde o valor por km ou por hora, em vez de mostrar zero.

**Na Visão geral:** a sobra do mês entra como renda; o que está a receber aparece como ainda não caído. Se o combustível é pago num cartão cadastrado no +Ctrl, ele já está na fatura: a pessoa marca isso e a Visão geral não desconta de novo. Se a pessoa já cadastrou renda de autônomo, perguntamos se é o mesmo dinheiro, para não somar duas vezes. Gasto lançado em Corridas não entra de novo nos gastos do mês. Financiamento, seguro e IPVA continuam onde já estão no +Ctrl.

**Corrida lida não vira ganho sozinha:** o app vê a oferta, mas não tem como saber com certeza se ela foi feita nem o valor final. As ofertas lidas servem para o histórico e a comparação. O ganho do dia vem do print ou do que a pessoa digita.

## Dados de fora
| Dado | Fonte | Como |
|---|---|---|
| Preço do combustível e postos | ANP, `ultimas-4-semanas-gasolina-etanol.csv` e `-diesel-gnv.csv` | Função agendada duas vezes por semana (a ANP não publica sempre no mesmo dia). Conferido em 25/12/2026: 413 cidades, 5.953 postos, coleta até 18/12/2026 |
| Leitura do print | IA que o +Ctrl já usa (`AI_API_URL`, `AI_MODEL`) | Nova função `read-earnings`, com login e limite por dia |

Cidade fora da pesquisa usa a média do estado, e a tela diz isso. A pessoa sempre pode trocar o preço pelo que pagou. Se a ANP falhar, vale o último preço, com a data à vista.

Ficam de fora: tabela FIPE (não traz km por litro, então não ajuda na conta), API da Uber (acesso restrito, e os termos proíbem juntar os dados com os de concorrentes) e previsão de chuva (o Open-Meteo cobra para uso comercial).

## Banco (Supabase)
Todas as tabelas de pessoa com acesso só da própria pessoa.
- `driver_profiles`: veículo, consumo, combustível, cidade, apps, metas, mínimos do semáforo, aceite do risco (data e versão).
- `driver_days`: um por pessoa e dia, com km, minutos, preço e consumo usados.
- `driver_earnings`: ganho por app, empresa ou loja em cada dia: valor fechado, por pacote ou diária + entregas; a data em que caiu; a origem (digitado ou print).
- `driver_costs`: gastos do trabalho.
- `driver_offers` (etapa 3): ofertas lidas, sem endereço nem dado de passageiro. Apagadas depois de 12 meses.
- `fuel_prices`: por cidade e combustível, a média, a lista de preços e os postos mais baratos da ANP. Só leitura.
- `screen_rules` (etapa 3): regras de leitura por app e versão, só leitura.

`driver_*` entra na exportação de dados e na exclusão de conta.

## Caminhos considerados
1. **Só o print do dia:** funciona em todo celular e não mexe com a Uber, mas não ajuda na hora de aceitar a corrida.
2. **Só o semáforo:** é o que os concorrentes têm de mais procurado, mas não existe no iPhone e pode custar a conta da pessoa.
3. **Os dois (escolhido pelo Gabriel):** o print é a base para todos; o semáforo é opcional, com aviso.

Sobre onde pôr o semáforo:
- **Dentro do +Ctrl:** um app só, mas todo cliente veria um pedido de permissão pesado, e uma recusa do Google atingiria o app inteiro.
- **App separado (proposta):** isola os dois riscos. O custo é instalar mais um app.

## Ordem
1. Tela Corridas e entregas com digitação, a receber, contas e gasolina da ANP.
2. Print do dia.
3. App do semáforo, primeiro só com a Uber; depois 99 e iFood.

Cada etapa passa pelo Gabriel antes de ir ao ar, e o banco de produção só muda com o OK dele.

## O que depende de outras pessoas
- Prints de corridas tocando na Uber, na 99 e no iFood, com nome e endereço cobertos, e alguém que rode para testar.
- Conta na Google Play Console. Conta pessoal nova exige 12 pessoas testando por 14 dias. O Google precisa aprovar o uso da leitura de tela e pode recusar.
- Política de Privacidade: incluir os dados de Corridas e a leitura de tela, antes de abrir para clientes.

## Como saber que deu certo
- Fechar o dia com um print leva menos de um minuto.
- As contas batem com um dia real calculado à mão.
- Em um conjunto de prints reais de cada app, o semáforo lê o valor, o km e o tempo certos, ou não mostra nada.

## Fora do escopo
Aceitar ou recusar sozinho, câmera escondida, mapa de regiões boas, imposto de renda e MEI, rastrear km por GPS, comparar com outros motoristas.

## Imagem para postar

Pedido em 25/12/2026, no estilo do Strava. Cada dia fechado vira um PNG de 1080x1920 com a estrada, os km e o tempo.

- Fundos: escuro, foto da pessoa ou transparente (figurinha para o story).
- Começa sem valores em reais; a pessoa liga se quiser.
- O desenho é feito no aparelho. A foto não é enviada ao +Ctrl.
- No APK atual não dá para salvar a imagem; a tela avisa para abrir no navegador.
