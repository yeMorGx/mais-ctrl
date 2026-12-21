/** Cartões cadastrados pela pessoa. Só dados de identificação: nunca número completo, validade ou CVV. */
export type CardNetwork = "visa" | "mastercard" | "elo" | "amex" | "hipercard";
export type CardKind = "credit" | "debit" | "both";
export type CardFormat = "physical" | "virtual";

export type UserCard = {
  id: string;
  name: string;
  bank: string | null;
  last4: string;
  network: CardNetwork | null;
  kind: CardKind;
  format: CardFormat;
  color: string;
  closing_day: number | null;
  due_day: number | null;
  credit_limit: number | null;
};
export type CardDraft = Omit<UserCard, "id">;

export const KIND_LABEL: Record<CardKind, string> = { credit: "Crédito", debit: "Débito", both: "Crédito e débito" };
export const FORMAT_LABEL: Record<CardFormat, string> = { physical: "Físico", virtual: "Virtual" };
export const NETWORKS: { key: CardNetwork; label: string }[] = [
  { key: "mastercard", label: "Mastercard" }, { key: "visa", label: "Visa" }, { key: "elo", label: "Elo" },
  { key: "amex", label: "American Express" }, { key: "hipercard", label: "Hipercard" },
];

/**
 * Cores da face do cartão. Roxo e azul são permitidos só aqui, porque imitam o cartão do banco;
 * o resto da plataforma segue a paleta verde.
 */
export type CardTheme = { key: string; label: string; from: string; to: string; glow: string; ink: "light" | "dark" };
export const CARD_THEMES: CardTheme[] = [
  { key: "grafite", label: "Grafite", from: "#3A3D42", to: "#141517", glow: "#7C828C", ink: "light" },
  { key: "preto", label: "Preto", from: "#1E1E20", to: "#050506", glow: "#4A4A50", ink: "light" },
  { key: "prata", label: "Prata", from: "#F1F1EE", to: "#B9BBBC", glow: "#FFFFFF", ink: "dark" },
  { key: "dourado", label: "Dourado", from: "#D8B878", to: "#8A6530", glow: "#F6E2B3", ink: "dark" },
  { key: "verde", label: "Verde", from: "#1C8F62", to: "#07382A", glow: "#55DDA6", ink: "light" },
  { key: "roxo", label: "Roxo", from: "#8B22D6", to: "#4A0B80", glow: "#C779FF", ink: "light" },
  { key: "azul", label: "Azul", from: "#2A6BD8", to: "#0C2A66", glow: "#79B2FF", ink: "light" },
  { key: "laranja", label: "Laranja", from: "#FF8A1F", to: "#C94A00", glow: "#FFC27A", ink: "light" },
  { key: "vermelho", label: "Vermelho", from: "#DB2435", to: "#7A0715", glow: "#FF8087", ink: "light" },
];
export const themeOf = (key: string): CardTheme => CARD_THEMES.find((t) => t.key === key) ?? CARD_THEMES[0];

/** Bancos da lista, com o site (para achar a logo) e a cor sugerida. */
export const BANKS: { name: string; site: string; color: string }[] = [
  { name: "Nubank", site: "nubank.com.br", color: "roxo" },
  { name: "Itaú", site: "itau.com.br", color: "laranja" },
  { name: "Inter", site: "inter.co", color: "laranja" },
  { name: "C6 Bank", site: "c6bank.com.br", color: "preto" },
  { name: "Bradesco", site: "bradesco.com.br", color: "vermelho" },
  { name: "Santander", site: "santander.com.br", color: "vermelho" },
  { name: "Banco do Brasil", site: "bb.com.br", color: "azul" },
  { name: "Caixa", site: "caixa.gov.br", color: "azul" },
  { name: "Mercado Pago", site: "mercadopago.com.br", color: "azul" },
  { name: "PicPay", site: "picpay.com", color: "verde" },
  { name: "BTG Pactual", site: "btgpactual.com", color: "azul" },
  { name: "XP", site: "xpi.com.br", color: "preto" },
  { name: "Neon", site: "neon.com.br", color: "azul" },
  { name: "Sicredi", site: "sicredi.com.br", color: "verde" },
  { name: "Sicoob", site: "sicoob.com.br", color: "verde" },
];
export const bankSite = (name: string | null) => BANKS.find((b) => b.name === name)?.site ?? null;

export const EMPTY_CARD: CardDraft = {
  name: "", bank: null, last4: "", network: null, kind: "credit", format: "physical", color: "grafite",
  closing_day: null, due_day: null, credit_limit: null,
};

export const isCredit = (c: Pick<UserCard, "kind">) => c.kind !== "debit";

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Primeiro erro do formulário, ou null. */
export const cardError = (d: CardDraft, others: { name: string }[]): string | null => {
  if (!d.name.trim()) return "Dê um apelido ao cartão.";
  if (d.name.trim().length > 40) return "O apelido pode ter até 40 letras.";
  if (others.some((o) => sameName(o.name, d.name))) return "Você já tem um cartão com esse apelido.";
  if (!/^\d{4}$/.test(d.last4)) return "Preencha os 4 últimos números do cartão.";
  for (const [day, label] of [[d.closing_day, "fechamento"], [d.due_day, "vencimento"]] as const)
    if (day != null && (!Number.isInteger(day) || day < 1 || day > 31)) return `O dia de ${label} vai de 1 a 31.`;
  if (d.credit_limit != null && !(d.credit_limit >= 0)) return "Confira o limite.";
  return null;
};

/** O que a pilha mostra embaixo do cartão da frente. */
export type CardSummary = {
  /** Fatura em aberto que vence primeiro. */
  open: { amount: number; dueDate: string | null; month: string } | null;
  /** Quantas outras faturas do cartão ainda não foram pagas. */
  moreOpen: number;
  /** Soma mensal das parcelas ativas. */
  installments: number;
};
type BillRow = { card_id?: string | null; amount: number; due_date: string | null; reference_month: string; is_paid: boolean };
type InstallmentRow = { card_id?: string | null; installment_value: number; is_active: boolean };

export const summarize = (cardId: string, bills: BillRow[], installments: InstallmentRow[]): CardSummary => {
  const open = bills.filter((b) => b.card_id === cardId && !b.is_paid)
    .sort((a, b) => (a.due_date ?? a.reference_month).localeCompare(b.due_date ?? b.reference_month));
  return {
    open: open[0] ? { amount: Number(open[0].amount), dueDate: open[0].due_date, month: open[0].reference_month } : null,
    moreOpen: Math.max(0, open.length - 1),
    installments: installments.filter((i) => i.card_id === cardId && i.is_active).reduce((s, i) => s + Number(i.installment_value), 0),
  };
};

/** Data de vencimento (yyyy-mm-dd) do dia escolhido dentro do mês; dia 31 vira o último dia do mês. */
export const dueInMonth = (month: Date, day: number) => {
  const last = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  return `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}-${String(Math.min(day, last)).padStart(2, "0")}`;
};
