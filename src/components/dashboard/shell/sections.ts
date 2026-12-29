import {
  ArrowLeftRight, Bike, Building2, CalendarCheck, CalendarClock, CalendarDays, CalendarHeart, CreditCard, FileText, Gauge, Gem, Gift, Globe, HandCoins, Headphones, Heart, Home, Landmark, LineChart, ListChecks, Percent, Scale, ScrollText, TreePalm,
  MapPin, MessageSquare, Receipt, Repeat, Settings, Share2, ShoppingBag, Sparkles, Star, Ticket, TrendingUp, UserRound, Users, type LucideIcon,
} from "lucide-react";
import { isDemo } from "@/demo/install";

/** Uma tela do painel (Meu espaço, Couple ou Negócio). `subs` são as divisões internas (ex.: Cartões → Faturas | Parcelas). */
export type Section = {
  key: string;
  /** Endereço da tela no site. */
  path: string;
  label: string;
  icon: LucideIcon;
  /** Frase curta que diz o que tem na tela. Sem slogan. */
  hint?: string;
  /** Sem `path`, a divisão fica no endereço da própria tela (é a primeira que abre). */
  /** `within`: a divisão aparece dentro de outra (o menu de Configurações), não nas abas do topo. */
  subs?: { key: string; path?: string; label: string; within?: string }[];
};

export const SECTIONS = {
  overview: { key: "overview", path: "/dashboard", label: "Visão geral", icon: Home, hint: "O que entra, o que sai e o que vence este mês." },
  subscriptions: { key: "subscriptions", path: "/assinaturas", label: "Assinaturas", icon: Repeat, hint: "Serviços que cobram todo mês ou todo ano." },
  fixed: { key: "fixed", path: "/gastos-fixos", label: "Gastos fixos", icon: CalendarCheck, hint: "Contas que você paga todo mês." },
  runs: { key: "runs", path: "/corridas", label: "+Driver", icon: Bike, hint: "Corridas e entregas: quanto sobra do que você ganha rodando." },
  cards: {
    key: "cards", path: "/cartoes", label: "Cartões", icon: CreditCard, hint: "Faturas de cada cartão e compras parceladas.",
    subs: [{ key: "bills", label: "Faturas" }, { key: "installments", path: "parcelas", label: "Parcelas" }, { key: "mine", path: "meus", label: "Meus cartões" }],
  },
  bills: {
    key: "bills", path: "/vencimentos", label: "Vencimentos", icon: CalendarClock, hint: "Tudo que vence, por data.",
    subs: [{ key: "calendar", label: "Calendário" }, { key: "alerts", path: "renovacoes", label: "Renovações" }],
  },
  statement: { key: "statement", path: "/extrato", label: "Extrato", icon: Receipt, hint: "Importe o extrato do banco e veja para onde foi o dinheiro." },
  purchases: { key: "purchases", path: "/compras", label: "Compras online", icon: ShoppingBag, hint: "O que você comprou na internet, por mês." },
  debts: {
    key: "debts", path: "/dividas", label: "Dívidas", icon: Landmark, hint: "Quem te deve, o que você deve e financiamentos.",
    subs: [{ key: "debto", label: "Debto" }, { key: "loans", path: "emprestimos", label: "Empréstimos" }, { key: "financings", path: "financiamentos", label: "Financiamentos" }],
  },
  investments: {
    key: "investments", path: "/investimentos", label: "+Invest", icon: TrendingUp, hint: "Ações, FIIs, cripto e renda fixa com o valor de hoje.",
    subs: [{ key: "wallet", label: "Carteira" }, { key: "watchlist", path: "favoritos", label: "Favoritos" }, { key: "calculators", path: "calculadoras", label: "Calculadoras" }],
  },
  tasks: { key: "tasks", path: "/tarefas", label: "Tarefas", icon: ListChecks, hint: "Lembretes de pagar, cancelar ou conferir." },
  "ctrl-ai": { key: "ctrl-ai", path: "/ctrl-ai", label: "Ctrl AI", icon: Sparkles },
  analysis: { key: "analysis", path: "/analise", label: "Análise", icon: LineChart, hint: "Quanto cada assinatura pesa no seu mês." },
  share: { key: "share", path: "/divididas", label: "+Share", icon: Share2, hint: "Assinaturas divididas com outras pessoas." },
  account: {
    key: "account", path: "/conta", label: "Conta", icon: UserRound,
    subs: [
      { key: "settings", label: "Configurações" },
      { key: "profile", path: "perfil", label: "Perfil", within: "settings" },
      { key: "plan", path: "plano", label: "Plano", within: "settings" },
      { key: "alerts", path: "avisos", label: "Avisos", within: "settings" },
      { key: "prefs", path: "preferencias", label: "Preferências", within: "settings" },
      { key: "devices", path: "aparelhos", label: "Aparelhos", within: "settings" },
      { key: "security", path: "seguranca", label: "Segurança", within: "settings" },
      { key: "data", path: "dados", label: "Seus dados", within: "settings" },
      { key: "help", path: "ajuda", label: "Ajuda" },
    ],
  },
  team: { key: "team", path: "/equipe", label: "Equipe", icon: Users, hint: "Quem tem acesso de admin ou suporte." },
  "site-management": { key: "site-management", path: "/site", label: "Site", icon: Globe },
  "live-chat": { key: "live-chat", path: "/chat-ao-vivo", label: "Chat ao vivo", icon: MessageSquare },
  "support-admin": { key: "support-admin", path: "/atendimento", label: "Suporte", icon: Headphones },
} satisfies Record<string, Section>;

export type SectionKey = keyof typeof SECTIONS;

/** Telas do Couple. É outro espaço, com menu próprio. */
export const COUPLE_SECTIONS = {
  month: { key: "month", path: "/mais2", label: "Nosso mês", icon: Heart },
  bills: { key: "bills", path: "/mais2/contas", label: "Contas", icon: Receipt },
  dreams: { key: "dreams", path: "/mais2/sonhos", label: "Sonhos", icon: Star },
  wealth: { key: "wealth", path: "/mais2/patrimonio", label: "Patrimônio", icon: Gem },
  wishes: { key: "wishes", path: "/mais2/desejos", label: "Desejos", icon: Gift },
  places: { key: "places", path: "/mais2/lugares", label: "Lugares", icon: MapPin },
  outings: { key: "outings", path: "/mais2/encontros", label: "Encontros", icon: Ticket },
  calendar: { key: "calendar", path: "/mais2/calendario", label: "Calendário", icon: CalendarDays },
  dates: { key: "dates", path: "/mais2/datas", label: "Datas", icon: CalendarHeart },
  settings: { key: "settings", path: "/mais2/configuracoes", label: "Configurações do Couple", icon: Settings },
} satisfies Record<string, Section>;

export type CoupleSectionKey = keyof typeof COUPLE_SECTIONS;

/** Telas do Negócio: o espaço de quem é MEI ou dono de empresa pequena. */
export const BUSINESS_SECTIONS = {
  home: { key: "home", path: "/negocio", label: "Visão geral", icon: Home },
  receive: { key: "receive", path: "/negocio/receber", label: "A receber", icon: HandCoins, hint: "Quem te deve, quanto e quando." },
  contracts: { key: "contracts", path: "/negocio/contratos", label: "Contratos", icon: ScrollText, hint: "Quem te contrata, por quanto e até quando." },
  pay: { key: "pay", path: "/negocio/pagar", label: "A pagar", icon: CalendarClock, hint: "Contas, impostos e assinaturas do negócio." },
  draw: { key: "draw", path: "/negocio/retirada", label: "Retirada", icon: ArrowLeftRight, hint: "O dinheiro que sai do negócio e entra na sua vida pessoal." },
  ceiling: { key: "ceiling", path: "/negocio/teto", label: "Teto do MEI", icon: Gauge, hint: "Quanto você já faturou no ano e até onde pode ir." },
  timeoff: { key: "timeoff", path: "/negocio/ferias", label: "Férias e 13º", icon: TreePalm, hint: "Quanto guardar de cada nota e quantos dias já estão pagos." },
  tax: { key: "tax", path: "/negocio/imposto", label: "Imposto", icon: Percent, hint: "Quanto sai de cada nota e o que faz isso mudar." },
  compare: { key: "compare", path: "/negocio/pj-ou-clt", label: "PJ ou CLT", icon: Scale, hint: "Compare duas propostas de trabalho." },
  accountant: { key: "accountant", path: "/negocio/contador", label: "Contador", icon: FileText, hint: "Todo mês fechado em um resumo só." },
  setup: { key: "setup", path: "/negocio/cadastro", label: "Cadastro", icon: Building2, hint: "Nome, caixa, reserva e o que você já faturou." },
} satisfies Record<string, Section>;

export type BusinessSectionKey = keyof typeof BUSINESS_SECTIONS;

export type Space = "solo" | "couple" | "business";
/** Onde a pessoa está, lido do endereço. */
export type Place =
  | { space: "solo"; section: SectionKey; sub?: string; asset?: string }
  | { space: "couple"; section: CoupleSectionKey }
  | { space: "business"; section: BusinessSectionKey };

/* ---------- endereços ---------- */

/** Na demonstração tudo fica dentro de /demo, e a Visão geral é o próprio /demo. */
const inSite = (path: string) => (isDemo ? (path === "/dashboard" ? "/demo" : `/demo${path}`) : path);
const ASSET = `${SECTIONS.investments.path}/ativo`;

export const pathTo = (section: SectionKey, sub?: string) => {
  const s = SECTIONS[section] as Section;
  const extra = s.subs?.find((x) => x.key === sub)?.path;
  return inSite(extra ? `${s.path}/${extra}` : s.path);
};
export const couplePath = (section: CoupleSectionKey) => inSite(COUPLE_SECTIONS[section].path);
export const businessPath = (section: BusinessSectionKey) => inSite(BUSINESS_SECTIONS[section].path);
/** +Invest: página de um ativo. */
export const assetPath = (symbol: string) => inSite(`${ASSET}/${encodeURIComponent(symbol)}`);

const PLACES = new Map<string, Place>([
  ...Object.values(SECTIONS as Record<string, Section>).flatMap((s): [string, Place][] => {
    const section = s.key as SectionKey;
    return s.subs
      ? s.subs.map((x) => [x.path ? `${s.path}/${x.path}` : s.path, { space: "solo", section, sub: x.key }])
      : [[s.path, { space: "solo", section }]];
  }),
  // Endereço que Configurações já teve: segue abrindo.
  ["/conta/configuracoes", { space: "solo", section: "account", sub: "settings" }],
  ...Object.values(COUPLE_SECTIONS).map((s): [string, Place] => [s.path, { space: "couple", section: s.key as CoupleSectionKey }]),
  ...Object.values(BUSINESS_SECTIONS).map((s): [string, Place] => [s.path, { space: "business", section: s.key as BusinessSectionKey }]),
]);

/** Todas as rotas do painel, para o roteador. */
export const PANEL_ROUTES = ["/demo", ...[...PLACES.keys(), `${ASSET}/:symbol`].flatMap((p) => [p, `/demo${p}`])];

const SPACE_KEY = "ctrl.space";
/** Último espaço aberto neste aparelho. */
export const lastSpace = (): Space => {
  try { const s = localStorage.getItem(SPACE_KEY); return s === "couple" || s === "business" ? s : "solo"; } catch { return "solo"; }
};
/** Tela inicial de cada espaço. */
export const homeOf = (s: Space) => (s === "couple" ? couplePath("month") : s === "business" ? businessPath("home") : pathTo("overview"));
export const saveSpace = (s: Space) => { try { localStorage.setItem(SPACE_KEY, s); } catch { /* modo privado */ } };

/** Tela de um endereço, ou null quando ele não é do painel. */
export const placeOf = (pathname: string): Place | null => {
  const demo = /^\/demo(?=\/|$)/.test(pathname);
  const path = (demo ? pathname.slice("/demo".length) : pathname).replace(/\/+$/, "");
  if (demo && !path) return { space: "solo", section: "overview" };
  const symbol = path.startsWith(`${ASSET}/`) ? path.slice(ASSET.length + 1) : null;
  if (symbol && !symbol.includes("/")) {
    try { return { space: "solo", section: "investments", sub: "wallet", asset: decodeURIComponent(symbol).toUpperCase() }; } catch { return null; }
  }
  return PLACES.get(path.toLowerCase()) ?? null;
};

/** Nomes antigos de aba (links salvos, e-mails, ?tab=) → tela nova. */
const LEGACY: Record<string, [SectionKey, string?]> = {
  calendar: ["bills", "calendar"],
  alerts: ["bills", "alerts"],
  financings: ["debts", "financings"],
  loans: ["debts", "loans"],
  installments: ["cards", "installments"],
  profile: ["account", "profile"],
  settings: ["account", "settings"],
  help: ["account", "help"],
  ai: ["ctrl-ai"],
  plano: ["account", "plan"],
};

export const resolveTab = (tab: string | null, sub: string | null): { section: SectionKey; sub?: string } => {
  if (!tab) return { section: "overview" };
  if (tab in LEGACY) {
    const [section, s] = LEGACY[tab];
    return { section, sub: s };
  }
  if (tab in SECTIONS) {
    const section = tab as SectionKey;
    const subs = (SECTIONS[section] as Section).subs;
    const valid = subs?.some((x) => x.key === sub);
    return { section, sub: valid ? sub! : subs?.[0].key };
  }
  return { section: "overview" };
};

const OLD_COUPLE: Record<string, CoupleSectionKey> = { contas: "bills", sonhos: "dreams", patrimonio: "wealth" };

/** Endereço antigo (/dashboard?tab=…, ?space=couple) → o novo, com os outros parâmetros. null se já é novo. */
export const newAddress = (pathname: string, search: string): string | null => {
  const place = placeOf(pathname);
  if (place?.space !== "solo" || place.section !== "overview") return null;
  const q = new URLSearchParams(search);
  const couple = q.get("space") === "couple" || q.has("couple_token");
  if (!couple && !["tab", "ativo", "space", "mais2"].some((k) => q.has(k))) return null;
  const old = resolveTab(q.get("tab"), q.get("sub"));
  const asset = q.get("ativo");
  const to = couple ? couplePath(OLD_COUPLE[q.get("mais2") ?? ""] ?? "month") : asset ? assetPath(asset.toUpperCase()) : pathTo(old.section, old.sub);
  for (const k of ["tab", "sub", "ativo", "space", "mais2"]) q.delete(k);
  const rest = q.toString();
  return rest ? `${to}?${rest}` : to;
};
