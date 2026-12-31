import { Link } from "react-router-dom";
import { B, LegalPage, UL, type LegalSection } from "@/components/legal/LegalPage";
import { Contact } from "@/components/legal/Who";
import { openCookies } from "@/lib/cookies";

const Item = ({ name, what, time }: { name: string; what: string; time: string }) => (
  <li className="py-4 first:pt-0 last:pb-0">
    <p><B>{name}</B></p>
    <p className="mt-1">{what}</p>
    <p className="mt-1 text-sm opacity-70">Por quanto tempo: {time}</p>
  </li>
);
const List = ({ children }: { children: React.ReactNode }) => <ul className="divide-y divide-black/10 rounded-3xl bg-black/[.035] p-6">{children}</ul>;

const sections: LegalSection[] = [
  {
    id: "o-que-sao",
    title: "O que são",
    body: (
      <>
        <p>Cookies são pequenos arquivos que um site guarda no seu navegador. O +Ctrl usa quase sempre outro recurso, o armazenamento do navegador, que faz o mesmo papel. Aqui chamamos tudo de cookie.</p>
        <p>No aplicativo guardamos só o necessário no aparelho, sem medição de uso. O resto desta página vale para o site.</p>
      </>
    ),
  },
  {
    id: "escolha",
    title: "Sua escolha",
    body: (
      <>
        <p>Só os necessários funcionam sem perguntar. Os outros começam desligados e só ligam se você deixar. Recusar não tira nenhuma função do +Ctrl.</p>
        <p>Você muda de ideia quando quiser. Ao desligar a medição, apagamos também do nosso servidor o que o seu navegador já tinha enviado. A pergunta volta a cada 6 meses.</p>
        <button type="button" onClick={openCookies} className="rounded-full bg-[#0C3B2C] px-6 py-3 text-[15px] font-semibold text-[#F4F1EA] transition hover:brightness-125">Mudar minha escolha</button>
      </>
    ),
  },
  {
    id: "necessarios",
    title: "Necessários",
    body: (
      <>
        <p>Base legal: execução do contrato com você e segurança da conta.</p>
        <List>
          <Item name="Login" what="Mantém você dentro da conta e guarda onde o cadastro parou." time="até você sair da conta ou terminar o cadastro" />
          <Item name="Preferências" what="Idioma, tema, valores escondidos, menu, último espaço aberto e avisos que você já fechou." time="até você limpar o navegador" />
          <Item name="Dados do painel" what="Um pouco do que você cadastrou, como o planejamento do mês e lugares recentes, para abrir mais rápido. Fica no seu navegador." time="até você limpar o navegador" />
          <Item name="Convites e links de +Premium" what="Lembra o link que você abriu até a conta ser criada." time="até o link ser usado" />
          <Item name="Sua escolha de cookies" what="Para não perguntar toda vez." time="6 meses" />
        </List>
      </>
    ),
  },
  {
    id: "medicao",
    title: "Medição de uso (opcional)",
    body: (
      <>
        <p>Base legal: o seu consentimento. Serve para saber quais telas ajudam, onde as pessoas desistem e de onde vêm as visitas, e assim melhorar o +Ctrl.</p>
        <List>
          <Item name="mc:visitor" what="Um número sorteado que diz só que é o mesmo navegador. Não é ligado à sua conta." time="6 meses" />
          <Item name="mc:visit" what="Um número sorteado para cada visita." time="até você fechar a aba" />
        </List>
        <p>Junto vão a tela aberta, o site de onde você veio, o tipo de aparelho, o idioma e se você criou uma conta ou abriu o pagamento. <B>Não gravamos na medição o seu nome, e-mail, endereço IP, valores ou o que você cadastrou.</B> Os dados ficam no nosso banco de dados por até 6 meses e não vão para empresas de publicidade.</p>
      </>
    ),
  },
  {
    id: "indicacao",
    title: "Indicação (opcional)",
    body: (
      <>
        <p>Base legal: o seu consentimento. Se você chegou pelo link de um afiliado, guardamos o código dele para creditar a indicação.</p>
        <List><Item name="maisctrl_ref" what="O código de quem indicou você." time="30 dias, ou até a conta ser criada" /></List>
        <p>Sem a permissão, nada é gravado: o código vale só enquanto a página estiver aberta.</p>
      </>
    ),
  },
  {
    id: "terceiros",
    title: "Outras empresas",
    body: (
      <>
        <p>Não usamos cookies de publicidade nem de rastreamento de outras empresas. Algumas partes do site carregam arquivos de fora, e essas empresas recebem dados técnicos do acesso, como o endereço IP:</p>
        <UL>
          <li><B>Google:</B> fontes, ícones de marcas e fotos de lugares;</li>
          <li><B>Simple Icons:</B> logos de marcas;</li>
          <li><B>OpenFreeMap e Komoot:</B> mapas e busca de endereços, só quando você usa;</li>
          <li><B>Binance, brapi e CoinGecko:</B> cotações e logos de investimentos.</li>
        </UL>
        <p>Ao pagar o +Premium ou entrar com o Google ou a Apple, você vai para a página da Stripe, do Google ou da Apple. Lá valem os cookies e as políticas delas.</p>
      </>
    ),
  },
  {
    id: "navegador",
    title: "Bloquear pelo navegador",
    body: (
      <>
        <p>Você também pode apagar ou bloquear cookies no próprio navegador. Se bloquear os necessários, o login pode parar de funcionar.</p>
        <UL>
          <li><B>Chrome:</B> Configurações, Privacidade e segurança, Cookies de terceiros;</li>
          <li><B>Safari no iPhone:</B> Ajustes, Apps, Safari, Avançado;</li>
          <li><B>Firefox:</B> Configurações, Privacidade e Segurança;</li>
          <li><B>Edge:</B> Configurações, Privacidade, pesquisa e serviços, Cookies.</li>
        </UL>
      </>
    ),
  },
  {
    id: "contato",
    title: "Seus direitos e contato",
    body: (
      <>
        <p>Você pode pedir acesso, correção ou exclusão dos seus dados e reclamar na ANPD. Os direitos completos estão na <Link to="/privacy#direitos" className="underline underline-offset-2">Política de Privacidade</Link>.</p>
        <p>Fale com a gente: <Contact />.</p>
      </>
    ),
  },
];

const Cookies = () => (
  <LegalPage
    kicker="Política de Cookies"
    title="O que fica no seu navegador"
    updated="31 de dezembro de 2026"
    summary={[
      "Só os cookies necessários funcionam sem a sua permissão.",
      "A medição de uso e a indicação de afiliado começam desligadas.",
      "Não usamos cookies de publicidade.",
      "Você muda a escolha quando quiser, aqui ou no rodapé do site.",
    ]}
    sections={sections}
    other={{ to: "/privacy", label: "Política de Privacidade" }}
  />
);

export default Cookies;
