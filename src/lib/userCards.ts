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
  /** Desenho de fundo (CARD_PATTERNS). */
  pattern: string;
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

/** Bancos da lista, com a logo de uma cor só (public/brands/banks), a proporção dela e a cor sugerida. */
export const BANKS: { name: string; logo: string; ratio: number; color: string }[] = [
  { name: "Nubank", logo: "nubank", ratio: 1.818, color: "roxo" },
  { name: "Itaú", logo: "itau", ratio: 2.25, color: "laranja" },
  { name: "Inter", logo: "inter", ratio: 1.075, color: "laranja" },
  { name: "C6 Bank", logo: "c6", ratio: 1.854, color: "preto" },
  { name: "Bradesco", logo: "bradesco", ratio: 1.003, color: "vermelho" },
  { name: "Santander", logo: "santander", ratio: 1.003, color: "vermelho" },
  { name: "Banco do Brasil", logo: "banco-do-brasil", ratio: 1.011, color: "azul" },
  { name: "Caixa", logo: "caixa", ratio: 1.204, color: "azul" },
  { name: "Mercado Pago", logo: "mercado-pago", ratio: 1.446, color: "azul" },
  { name: "PicPay", logo: "picpay", ratio: 1.143, color: "verde" },
  { name: "BTG Pactual", logo: "btg", ratio: 1.094, color: "azul" },
  { name: "XP", logo: "xp", ratio: 1.157, color: "preto" },
  { name: "Neon", logo: "neon", ratio: 4.596, color: "azul" },
  { name: "Sicredi", logo: "sicredi", ratio: 1.001, color: "verde" },
  { name: "Sicoob", logo: "sicoob", ratio: 1.136, color: "verde" },
];
export const bankOf = (name: string | null) => BANKS.find((b) => b.name === name) ?? null;

export const EMPTY_CARD: CardDraft = {
  name: "", bank: null, last4: "", network: null, kind: "credit", format: "physical", color: "grafite", pattern: "arcos",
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

/** Data de vencimento (yyyy-mm-dd) do dia escolhido dentro do mês; dia 31 vira o último dia do mês. */
export const dueInMonth = (month: Date, day: number) => {
  const last = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  return `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}-${String(Math.min(day, last)).padStart(2, "0")}`;
};
