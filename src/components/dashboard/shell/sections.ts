import {
  CalendarCheck, CalendarClock, CreditCard, Globe, Headphones, Home, Landmark, LineChart, ListChecks,
  MessageSquare, Receipt, Repeat, Share2, ShoppingBag, Sparkles, TrendingUp, UserRound, Users, type LucideIcon,
} from "lucide-react";

/** Uma tela do painel. `subs` são as divisões internas (ex.: Cartões → Faturas | Parcelas). */
export type Section = {
  key: string;
  label: string;
  icon: LucideIcon;
  /** Frase curta que diz o que tem na tela. Sem slogan. */
  hint?: string;
  subs?: { key: string; label: string }[];
};

export const SECTIONS = {
  overview: { key: "overview", label: "Visão geral", icon: Home, hint: "O que entra, o que sai e o que vence este mês." },
  subscriptions: { key: "subscriptions", label: "Assinaturas", icon: Repeat, hint: "Serviços que cobram todo mês ou todo ano." },
  fixed: { key: "fixed", label: "Gastos fixos", icon: CalendarCheck, hint: "Contas que você paga todo mês." },
  cards: {
    key: "cards", label: "Cartões", icon: CreditCard, hint: "Faturas de cada cartão e compras parceladas.",
    subs: [{ key: "bills", label: "Faturas" }, { key: "installments", label: "Parcelas" }, { key: "mine", label: "Meus cartões" }],
  },
  bills: {
    key: "bills", label: "Vencimentos", icon: CalendarClock, hint: "Tudo que vence, por data.",
    subs: [{ key: "calendar", label: "Calendário" }, { key: "alerts", label: "Renovações" }],
  },
  statement: { key: "statement", label: "Extrato", icon: Receipt, hint: "Importe o extrato do banco e veja para onde foi o dinheiro." },
  purchases: { key: "purchases", label: "Compras online", icon: ShoppingBag, hint: "O que você comprou na internet, por mês." },
  debts: {
    key: "debts", label: "Dívidas", icon: Landmark, hint: "Quem te deve, o que você deve e financiamentos.",
    subs: [{ key: "debto", label: "Debto" }, { key: "loans", label: "Empréstimos" }, { key: "financings", label: "Financiamentos" }],
  },
  investments: {
    key: "investments", label: "+Invest", icon: TrendingUp, hint: "Ações, FIIs, cripto e renda fixa com o valor de hoje.",
    subs: [{ key: "wallet", label: "Carteira" }, { key: "watchlist", label: "Favoritos" }, { key: "calculators", label: "Calculadoras" }],
  },
  tasks: { key: "tasks", label: "Tarefas", icon: ListChecks, hint: "Lembretes de pagar, cancelar ou conferir." },
  "ctrl-ai": { key: "ctrl-ai", label: "Ctrl AI", icon: Sparkles },
  analysis: { key: "analysis", label: "Análise", icon: LineChart, hint: "Quanto cada assinatura pesa no seu mês." },
  share: { key: "share", label: "+Share", icon: Share2, hint: "Assinaturas divididas com outras pessoas." },
  account: {
    key: "account", label: "Conta", icon: UserRound,
    subs: [{ key: "profile", label: "Perfil e plano" }, { key: "settings", label: "Configurações" }, { key: "help", label: "Ajuda" }],
  },
  team: { key: "team", label: "Equipe", icon: Users, hint: "Quem tem acesso de admin ou suporte." },
  "site-management": { key: "site-management", label: "Site", icon: Globe },
  "live-chat": { key: "live-chat", label: "Chat ao vivo", icon: MessageSquare },
  "support-admin": { key: "support-admin", label: "Suporte", icon: Headphones },
} satisfies Record<string, Section>;

export type SectionKey = keyof typeof SECTIONS;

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
