import { Link } from "react-router-dom";
import { B, LegalPage, UL, type LegalSection } from "@/components/legal/LegalPage";
import { AiCompany, Contact, Who } from "@/components/legal/Who";

const sections: LegalSection[] = [
  {
    id: "controlador",
    title: "Quem cuida dos seus dados",
    body: (
      <>
        <p>O responsável pelos dados tratados no +Ctrl (o "controlador", na LGPD) é <Who />.</p>
        <p>Para qualquer assunto de privacidade, fale com <Contact />.</p>
      </>
    ),
  },
  {
    id: "dados",
    title: "Quais dados coletamos",
    body: (
      <>
        <p><B>Que você informa:</B></p>
        <UL>
          <li>cadastro: nome, foto (se você quiser), e-mail e senha (guardada de forma criptografada). Se você entrar com o Google ou a Apple, recebemos deles o seu nome, o e-mail e a foto;</li>
          <li>perguntas do cadastro: o que você quer organizar, as assinaturas que marcou, a forma de pagamento, se divide contas e quando quer ser avisado. Se você responder, também guardamos a <B>faixa de renda</B> e se você costuma guardar ou investir (você pode escolher "Prefiro não dizer"). Essas respostas ficam na sua conta, protegidas para que só você acesse pelo app, e servem só para montar e personalizar o seu painel;</li>
          <li>o que você cadastra no painel: assinaturas, cartões e faturas, parcelas, financiamentos, empréstimos, dívidas, categorias e datas de vencimento;</li>
          <li>+Share e +Couple: e-mail das pessoas que você convida, o nome de quem tem a parte paga por outra pessoa, comprovantes de pagamento que você enviar e os dados que vocês compartilham;</li>
          <li>+Driver, se você usar: com o que você trabalha, veículo, combustível, cidade, ganhos, km, horas e gastos do trabalho;</li>
          <li>conversas com a Ctrl AI, mensagens ao suporte e respostas da pesquisa de feedback;</li>
          <li>afiliados: dados para pagamento das comissões, como a chave Pix.</li>
        </UL>
        <p><B>Se você conectar um banco pelo Open Finance:</B> nome da instituição, contas, saldos e transações que o banco enviar. A conexão só acontece se você autorizar, e você pode desconectar quando quiser.</p>
        <p><B>Pagamentos:</B> o +Premium é pago pela Stripe. Recebemos só o status da assinatura (ativa, cancelada, em teste) e o plano. <B>Não recebemos o número do seu cartão.</B></p>
        <p><B>Localização:</B> só se você permitir, para mostrar onde você está no mapa dos Lugares do Couple. O ponto exato fica no seu aparelho, a não ser que você ligue a localização para o seu par. Nesse caso, guardamos só a sua última posição, e o par só vê enquanto os dois estiverem ligados e por até 24 horas. Ao parar, ela é apagada na hora. Se você puser a casa no mapa, o endereço fica salvo no espaço do casal, o seu par também vê, e você tira quando quiser. Para as sugestões, usamos só a região aproximada, com cerca de 11 km, ou de 1 km quando vocês escolhem uma distância de até 5 km, apagada depois de cerca de duas semanas. No +Driver, a localização mostra os postos mais perto e, no app Android, conta os km do dia quando você manda contar: os pontos ficam no seu aparelho, e só os km e as horas que você salvar vão para a sua conta. No app Android, você pode escolher que a localização continue com o app fechado, no mapa do Couple e no +Driver. Enquanto estiver ligada, um aviso fica na barra do celular, e dá para parar por ele.</p>
        <p>Se você ligar “Contar ao par quando eu chegar”, o seu par recebe um aviso quando você chega em casa ou no trabalho, sai do trabalho, está perto ou fica com pouca bateria. O lugar do trabalho só você vê. Guardamos esses avisos por até 30 dias.</p>
        <p>Para os avisos do celular, o servidor lê o que você registrou no app (contas, cartões, assinaturas, investimentos, corridas e compras) e manda só o resumo para os seus aparelhos. Metas que você digitar em Avisos ficam salvas na sua conta. Cada tipo de aviso pode ser desligado.</p>
        <p><B>Coletados automaticamente:</B> dados técnicos de acesso (como endereço IP, navegador e horário), necessários para manter a conta segura. Também guardamos a página em que você estava ao enviar um feedback.</p>
      </>
    ),
  },
  {
    id: "uso",
    title: "Para que usamos",
    body: (
      <UL>
        <li><B>Fazer o app funcionar:</B> mostrar seu painel, somar valores, gerar gráficos e mandar avisos de vencimento (execução do contrato com você).</li>
        <li><B>Ctrl AI:</B> quando você faz uma pergunta, enviamos ao provedor de IA o necessário para responder, como saldos, até 50 transações recentes, assinaturas e financiamentos (execução do contrato).</li>
        <li><B>Print dos ganhos:</B> quando você escolhe um print no +Driver, a leitura de ganhos, km e horas é feita no seu aparelho. A imagem não é enviada nem guardada pelo +Ctrl, só os valores que você salvar (execução do contrato).</li>
        <li><B>Cobrança do +Premium</B> e cumprimento de obrigações legais e fiscais.</li>
        <li><B>Segurança:</B> evitar fraude e acesso indevido (legítimo interesse).</li>
        <li><B>Comunicação:</B> e-mails sobre a sua conta, como confirmação, recuperação de senha, avisos de cobrança e lembretes do calendário do Couple. Também podemos mandar ofertas do próprio +Ctrl (legítimo interesse). Para parar, desligue os e-mails em Avisos, nas Configurações, ou peça pelo nosso contato.</li>
        <li><B>Medir o uso do site</B>, só com a sua permissão (consentimento). Veja a <Link to="/cookies" className="underline underline-offset-2">Política de Cookies</Link>.</li>
        <li><B>Melhorar o produto</B> com base em feedback e em erros reportados (legítimo interesse).</li>
      </UL>
    ),
  },
  {
    id: "compartilhamento",
    title: "Com quem compartilhamos",
    body: (
      <>
        <p><B>Não vendemos seus dados.</B> Compartilhamos só com os fornecedores que fazem o serviço funcionar, e só o necessário:</p>
        <UL>
          <li><B>Supabase:</B> banco de dados, login e funções do servidor;</li>
          <li><B>Vercel:</B> hospedagem do site;</li>
          <li><B>Firebase (Google):</B> entrega os avisos do app Android. Recebe um código do seu aparelho e o texto do aviso, como o nome da conta, o valor e o dia;</li>
          <li><B>Stripe:</B> pagamentos do +Premium;</li>
          <li><B>Pluggy:</B> conexão com bancos pelo Open Finance, se você usar;</li>
          <li><B>Komoot (Photon) e OpenFreeMap:</B> busca de endereços, mapa dos Lugares do Couple e mapa de postos do +Driver, só quando você usa essa parte;</li>
          <li><B>Apify e Google Maps:</B> sugestões de lugares do Couple. Enviamos só a região aproximada, com cerca de 11 km, sem dizer quem pediu. As fotos vêm dos servidores do Google;</li>
          <li><B>Resend:</B> envio de e-mails;</li>
          <li><B>Twilio:</B> envio de notificações por mensagem;</li>
          <li><B>Provedor de IA da Ctrl AI:</B><AiCompany /> recebe a sua pergunta e os dados necessários para responder;</li>
          <li><B>Google e Apple:</B> login, se você escolher entrar com eles;</li>
          <li><B>Google e Simple Icons:</B> fontes e ícones de marcas. Recebem dados técnicos de acesso, como o IP, e qual ícone foi pedido, mas não os seus valores;</li>
          <li><B>Binance, brapi e CoinGecko:</B> cotações e logos de investimentos. Recebem o código do ativo consultado, sem dizer quanto você tem.</li>
        </UL>
        <p>Com as pessoas que você convida para o +Share ou o +Couple, compartilhamos apenas o que você escolher dividir. Também podemos entregar dados a autoridades quando a lei exigir.</p>
      </>
    ),
  },
  {
    id: "internacional",
    title: "Dados fora do Brasil",
    body: (
      <p>Parte desses fornecedores guarda ou processa dados em servidores fora do Brasil, como nos Estados Unidos. Nesses casos, usamos fornecedores que oferecem garantias de proteção de dados compatíveis com a LGPD.</p>
    ),
  },
  {
    id: "cookies",
    title: "Cookies e armazenamento no navegador",
    body: (
      <>
        <UL>
          <li><B>Sessão:</B> guardamos no seu navegador o acesso à conta, para você não precisar entrar toda vez.</li>
          <li><B>Preferências:</B> coisas como tema e avisos que você já fechou.</li>
          <li><B>Medição de uso e indicação de afiliado:</B> só se você permitir.</li>
        </UL>
        <p>Não usamos cookies de publicidade nem de rastreamento de terceiros. A lista completa, os prazos e o botão para mudar a sua escolha estão na <Link to="/cookies" className="underline underline-offset-2">Política de Cookies</Link>.</p>
      </>
    ),
  },
  {
    id: "seguranca",
    title: "Segurança",
    body: (
      <p>Usamos conexão criptografada (HTTPS), senhas criptografadas e regras no banco de dados para que cada pessoa só acesse os próprios dados. Nenhum sistema é 100% imune a falhas. Se acontecer um incidente que possa causar risco ou dano relevante a você, avisamos você e a ANPD, como manda a LGPD.</p>
    ),
  },
  {
    id: "retencao",
    title: "Por quanto tempo guardamos",
    body: (
      <p>Guardamos seus dados enquanto a conta existir. Quando você exclui a conta, apagamos os dados da conta, exceto o que a lei nos obriga a manter por mais tempo, como registros de pagamento para fins fiscais e registros de acesso por 6 meses (Marco Civil da Internet).</p>
    ),
  },
  {
    id: "extensao",
    title: "A +Ctrl Extension",
    body: (
      <>
        <p>A extensão do navegador é opcional. Quando você termina uma compra em uma loja compatível, ela pergunta se você quer registrar no +Ctrl. Nada sai do seu navegador antes de você clicar em Registrar.</p>
        <UL>
          <li>recebemos a loja, o item, o valor, a data, o tipo (compra ou assinatura), a categoria, o número do pedido e o endereço da página sem os parâmetros;</li>
          <li>não recebemos número de cartão, CPF, endereço, senha nem o conteúdo da página;</li>
          <li>para sugerir o nome do produto, a extensão guarda só no seu navegador o último produto que você abriu em uma loja compatível;</li>
          <li>a extensão só funciona nas lojas compatíveis e no site do +Ctrl;</li>
          <li>a chave dela só registra compras, e você pode revogar quando quiser em Compras online.</li>
        </UL>
      </>
    ),
  },
  {
    id: "direitos",
    title: "Seus direitos",
    body: (
      <>
        <p>Pela LGPD, você pode a qualquer momento:</p>
        <UL>
          <li>confirmar se tratamos seus dados e pedir uma cópia deles;</li>
          <li>corrigir dados errados ou desatualizados;</li>
          <li>pedir a exclusão da conta e dos dados;</li>
          <li>desconectar bancos do Open Finance e revogar permissões;</li>
          <li>saber com quem compartilhamos seus dados;</li>
          <li>reclamar na ANPD (Autoridade Nacional de Proteção de Dados).</li>
        </UL>
        <p>Baixar os seus dados e excluir a conta você faz sozinho, em Configurações, Seus dados. Para o resto, fale com <Contact />. Respondemos em até 15 dias.</p>
      </>
    ),
  },
  {
    id: "menores",
    title: "Menores de idade",
    body: <p>O +Ctrl é para maiores de 18 anos. Se soubermos que uma conta é de menor de idade, ela será encerrada.</p>,
  },
  {
    id: "mudancas",
    title: "Mudanças nesta política",
    body: <p>Se mudarmos algo importante, avisamos por e-mail ou no painel antes de a mudança valer. A data no topo mostra a última atualização.</p>,
  },
];

const Privacy = () => (
  <LegalPage
    kicker="Política de Privacidade"
    title="O que fazemos com os seus dados"
    updated="31 de dezembro de 2026"
    summary={[
      "Usamos seus dados para o app funcionar: painel, avisos de vencimento e a Ctrl AI.",
      "Não vendemos seus dados e não usamos cookies de publicidade. Medir o uso do site, só com a sua permissão.",
      "Não recebemos o número do seu cartão. O pagamento do +Premium é feito pela Stripe.",
      "Só conectamos seu banco pelo Open Finance se você autorizar, e você pode desconectar quando quiser.",
      "Você pode pedir uma cópia dos seus dados ou a exclusão da conta a qualquer momento.",
    ]}
    sections={sections}
    other={{ to: "/terms", label: "Termos de Serviço" }}
  />
);

export default Privacy;
