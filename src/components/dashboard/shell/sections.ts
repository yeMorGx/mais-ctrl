import {
  CalendarClock, CreditCard, Globe, Headphones, Home, Landmark, LineChart, ListChecks,
  MessageSquare, Receipt, Repeat, Share2, Sparkles, TrendingUp, UserRound, Users, type LucideIcon,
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
  overview: { key: "overview", label: "Overview", icon: Home, hint: "What comes in, what goes out and what is due this month." },
  subscriptions: { key: "subscriptions", label: "Subscriptions", icon: Repeat, hint: "Services that charge every month or every year." },
  cards: {
    key: "cards", label: "Cards", icon: CreditCard, hint: "Each card's statements and installment purchases.",
    subs: [{ key: "bills", label: "Bills" }, { key: "installments", label: "Installments" }],
  },
  bills: {
    key: "bills", label: "Due dates", icon: CalendarClock, hint: "Everything that is due, by date.",
    subs: [{ key: "calendar", label: "Calendar" }, { key: "alerts", label: "Renewals" }],
  },
  statement: { key: "statement", label: "Statement", icon: Receipt, hint: "Import your bank statement and see where the money went." },
  debts: {
    key: "debts", label: "Debts", icon: Landmark, hint: "Who owes you, what you owe and financing.",
    subs: [{ key: "debto", label: "Debto" }, { key: "loans", label: "Loans" }, { key: "financings", label: "Financing" }],
  },
  investments: {
    key: "investments", label: "+Invest", icon: TrendingUp, hint: "Stocks, ETFs, crypto and fixed income at today's value.",
    subs: [{ key: "wallet", label: "Carteira" }, { key: "watchlist", label: "Favoritos" }, { key: "calculators", label: "Calculadoras" }],
  },
  tasks: { key: "tasks", label: "Tarefas", icon: ListChecks, hint: "Lembretes de pagar, cancelar ou conferir." },
  "ctrl-ai": { key: "ctrl-ai", label: "Ctrl AI", icon: Sparkles },
  analysis: { key: "analysis", label: "Analysis", icon: LineChart, hint: "How much each subscription weighs on your month." },
  share: { key: "share", label: "+Share", icon: Share2, hint: "Subscriptions split with other people." },
  account: {
    key: "account", label: "Account", icon: UserRound,
    subs: [{ key: "profile", label: "Profile and plan" }, { key: "settings", label: "Settings" }, { key: "help", label: "Help" }],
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
