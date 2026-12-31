import { Link } from "react-router-dom";
import { B, LegalPage, UL, type LegalSection } from "@/components/legal/LegalPage";
import { Contact, Who } from "@/components/legal/Who";
import { BASIC_LIMIT, brl, FREE_LIMIT, PRICES, TRIAL_DAYS } from "@/lib/planPrices";

const sections: LegalSection[] = [
  {
    id: "quem-somos",
    title: "Quem oferece o serviço",
    body: (
      <>
        <p>O +Ctrl é oferecido por <Who />, aqui chamado de "nós".</p>
        <p>Ao criar uma conta ou usar o +Ctrl pelo site ou pelo app Android, você concorda com estes termos e com a <Link to="/privacy" className="underline underline-offset-2">Política de Privacidade</Link>. Se não concordar, não use o serviço.</p>
      </>
    ),
  },
  {
    id: "o-servico",
    title: "O que o +Ctrl faz",
    body: (
      <>
        <p>O +Ctrl é uma ferramenta de organização financeira pessoal. Com ele você pode:</p>
        <UL>
          <li>cadastrar assinaturas, cartões, faturas, parcelas, financiamentos, empréstimos e dívidas;</li>
          <li>receber avisos antes dos vencimentos;</li>
          <li>ver gráficos e totais do mês e do ano;</li>
          <li>dividir uma assinatura com outras pessoas (+Share) e organizar as finanças a dois (+Couple);</li>
          <li>conectar contas bancárias pelo Open Finance, se quiser;</li>
          <li>conversar com a Ctrl AI sobre os seus números.</li>
        </UL>
        <p><B>O +Ctrl não é banco, não movimenta dinheiro e não faz pagamentos por você.</B> Ele mostra e organiza informações. Pagar, cancelar ou contratar continua sendo feito por você, direto com cada empresa.</p>
      </>
    ),
  },
  {
    id: "conta",
    title: "Sua conta",
    body: (
      <UL>
        <li>Você precisa ter 18 anos ou mais.</li>
        <li>Use dados verdadeiros no cadastro e mantenha o e-mail atualizado, porque é por ele que recuperamos o acesso.</li>
        <li>A senha é pessoal. Se desconfiar que alguém entrou na sua conta, troque a senha e fale com o suporte.</li>
        <li>Você é responsável pelo que for feito na sua conta.</li>
      </UL>
    ),
  },
  {
    id: "planos",
    title: "Planos, cobrança e cancelamento",
    body: (
      <>
        <UL>
          <li><B>Grátis:</B> {`até ${FREE_LIMIT} assinaturas cadastradas, sem cobrança e sem pedir cartão.`}</li>
          <li><B>+Essential:</B> {`${brl(PRICES.basic.monthly)} por mês ou ${brl(PRICES.basic.annualTotal)} por ano, com até ${BASIC_LIMIT} assinaturas cadastradas.`}</li>
          <li><B>+Premium mensal:</B> {`${brl(PRICES.premium.monthly)} por mês.`}</li>
          <li><B>+Premium anual:</B> {`${brl(PRICES.premium.annualTotal)} por ano, com ${TRIAL_DAYS} dias de teste grátis.`}</li>
        </UL>
        <p>Os pagamentos são processados pela Stripe. Nós não vemos nem guardamos o número do seu cartão.</p>
        <p><B>Renovação.</B> O plano pago renova sozinho no fim de cada período (mês ou ano), no mesmo valor, até você cancelar. Se o preço mudar, avisamos por e-mail antes da renovação seguinte.</p>
        <p><B>Teste grátis.</B> {`No +Premium anual, a cobrança acontece no fim dos ${TRIAL_DAYS} dias. Se cancelar antes disso, não é cobrado nada.`}</p>
        <p><B>Cancelamento.</B> Você pode cancelar quando quiser, na área de assinatura do painel. O plano continua ativo até o fim do período já pago e depois a conta volta para o plano grátis, sem apagar seus dados.</p>
      </>
    ),
  },
  {
    id: "reembolso",
    title: "Direito de arrependimento e reembolso",
    body: (
      <>
        <p>Como a compra é feita pela internet, você pode desistir em até <B>7 dias</B> depois do pagamento e receber o valor de volta por inteiro, sem precisar explicar o motivo (art. 49 do Código de Defesa do Consumidor).</p>
        <p>Para isso, fale com <Contact />. O estorno é feito no mesmo meio de pagamento usado na compra. O prazo para aparecer na fatura depende do banco ou da operadora do cartão.</p>
        <p>Depois dos 7 dias, o cancelamento vale para as próximas cobranças, sem devolução do período em andamento.</p>
      </>
    ),
  },
  {
    id: "informacoes",
    title: "Sobre os números e a Ctrl AI",
    body: (
      <UL>
        <li>Os valores mostrados vêm do que você cadastra e, se você conectar, dos dados enviados pelos bancos via Open Finance. Se algo estiver errado na origem, vai aparecer errado aqui também.</li>
        <li>Avisos de vencimento dependem de datas corretas e de o seu aparelho ou e-mail receber a mensagem. Não deixe de acompanhar suas contas por outros meios.</li>
        <li>A Ctrl AI responde com base nos seus dados e pode errar. As respostas são informativas e <B>não são recomendação de investimento</B> nem consultoria financeira.</li>
      </UL>
    ),
  },
  {
    id: "uso",
    title: "O que não é permitido",
    body: (
      <UL>
        <li>usar o +Ctrl para algo ilegal ou para enganar outras pessoas;</li>
        <li>tentar acessar contas ou dados de outras pessoas;</li>
        <li>atrapalhar o funcionamento do serviço, sobrecarregar os servidores ou explorar falhas;</li>
        <li>usar convites do +Share ou do +Couple para enviar mensagens a quem não pediu;</li>
        <li>copiar ou revender o serviço.</li>
      </UL>
    ),
  },
  {
    id: "afiliados",
    title: "Programa de afiliados",
    body: (
      <p>Se você participa do programa de afiliados, as comissões seguem as regras mostradas na área de afiliados do painel. Podemos recusar ou cancelar comissões de indicações falsas, autoindicações ou compras estornadas.</p>
    ),
  },
  {
    id: "disponibilidade",
    title: "Disponibilidade e responsabilidade",
    body: (
      <>
        <p>Trabalhamos para manter o +Ctrl no ar e seus dados seguros, mas o serviço pode ficar fora do ar por manutenção ou por falhas de fornecedores (hospedagem, bancos, Open Finance).</p>
        <p>Nada nestes termos limita direitos que a lei garante a você como consumidor.</p>
      </>
    ),
  },
  {
    id: "encerramento",
    title: "Encerramento da conta",
    body: (
      <p>Você pode parar de usar e pedir a exclusão da conta a qualquer momento (veja como na <Link to="/privacy#direitos" className="underline underline-offset-2">Política de Privacidade</Link>). Podemos suspender contas que descumpram estes termos, avisando por e-mail sempre que possível.</p>
    ),
  },
  {
    id: "mudancas",
    title: "Mudanças nestes termos",
    body: (
      <p>Se mudarmos algo importante, avisamos por e-mail ou no painel antes de a mudança valer. A data no topo desta página mostra a última atualização.</p>
    ),
  },
  {
    id: "lei",
    title: "Lei e contato",
    body: (
      <>
        <p>Estes termos seguem as leis do Brasil. Qualquer disputa pode ser levada ao foro da cidade onde você mora.</p>
        <p>Dúvidas: <Contact />.</p>
      </>
    ),
  },
];

const Terms = () => (
  <LegalPage
    kicker="Termos de Serviço"
    title="As regras de uso do +Ctrl"
    updated="31 de dezembro de 2026"
    summary={[
      `O plano grátis cobre até ${FREE_LIMIT} assinaturas. O +Premium custa ${brl(PRICES.premium.monthly)} por mês ou ${brl(PRICES.premium.annualTotal)} por ano.`,
      "O plano pago renova sozinho e você cancela quando quiser, no próprio painel.",
      "Desistiu em até 7 dias depois de pagar? Devolvemos o valor inteiro.",
      "O +Ctrl organiza informações. Ele não é banco e não paga contas por você.",
      "A Ctrl AI pode errar e não dá recomendação de investimento.",
    ]}
    sections={sections}
    other={{ to: "/privacy", label: "Política de Privacidade" }}
  />
);

export default Terms;
