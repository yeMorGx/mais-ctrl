/* Catálogo e respostas do onboarding do "Começar grátis". */

export type Catalog = { name: string; price: number };

/** Valores sugeridos (plano mais comum). A pessoa ajusta no passo seguinte. */
export const CATALOG: Catalog[] = [
  { name: "Netflix", price: 44.9 },
  { name: "Spotify", price: 21.9 },
  { name: "YouTube Premium", price: 24.9 },
  { name: "Amazon Prime", price: 19.9 },
  { name: "Disney+", price: 46.9 },
  { name: "HBO Max", price: 29.9 },
  { name: "Globoplay", price: 22.9 },
  { name: "Apple TV+", price: 21.9 },
  { name: "Paramount+", price: 18.9 },
  { name: "Crunchyroll", price: 19.99 },
  { name: "Apple Music", price: 21.9 },
  { name: "Deezer", price: 22.9 },
  { name: "iCloud+", price: 5.9 },
  { name: "Google One", price: 9.99 },
  { name: "ChatGPT Plus", price: 110 },
  { name: "PlayStation Plus", price: 37.9 },
  { name: "Duolingo Super", price: 39.99 },
  { name: "Clube iFood", price: 5.95 },
  { name: "Uber One", price: 19.9 },
  { name: "Academia", price: 119.9 },
];

export const FREE_LIMIT = 5;

export type Focus = "assinaturas" | "fatura" | "parcelas" | "dividas" | "tudo";
export type Payment = "credit" | "debit" | "pix" | "boleto";
export type Sharing = "sozinho" | "casal" | "grupo";
export type Income = "ate2" | "2a4" | "4a7" | "7a12" | "12mais" | "nao";
export type Invest = "regular" | "asvezes" | "nao" | "quero";

/** Faixas de renda mensal líquida. mid é o meio da faixa, usado só pra contas aproximadas. */
export const INCOME: { id: Income; label: string; mid: number | null }[] = [
  { id: "ate2", label: "Até R$ 2.000", mid: 1500 },
  { id: "2a4", label: "De R$ 2.000 a R$ 4.000", mid: 3000 },
  { id: "4a7", label: "De R$ 4.000 a R$ 7.000", mid: 5500 },
  { id: "7a12", label: "De R$ 7.000 a R$ 12.000", mid: 9500 },
  { id: "12mais", label: "Mais de R$ 12.000", mid: 15000 },
  { id: "nao", label: "Prefiro não dizer", mid: null },
];
export const incomeMid = (id: Income | null | undefined) => INCOME.find((x) => x.id === id)?.mid ?? null;

export type PickedSub = { name: string; value: number; day: number };

export type OnboardingAnswers = {
  focus: Focus | null;
  subs: PickedSub[];
  payment: Payment | null;
  sharing: Sharing | null;
  remindDays: number | null;
  income?: Income | null;
  invest?: Invest | null;
};

export const PENDING_KEY = "maisctrl_onboarding_pending";

/** Próxima data (YYYY-MM-DD) em que cai o dia do mês informado. */
export const nextDate = (day: number, from = new Date()) => {
  const y = from.getFullYear();
  const m = from.getMonth();
  const clamp = (yy: number, mm: number) => Math.min(day, new Date(yy, mm + 1, 0).getDate());
  let d = new Date(y, m, clamp(y, m));
  if (d < new Date(y, m, from.getDate())) d = new Date(y, m + 1, clamp(y, m + 1));
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/* ---------- números de pesquisa usados nas comparações (sempre com fonte na tela) ---------- */

/** Bango, "A Guerra das Assinaturas", abr–mai 2024: R$ 1.416/ano em assinaturas digitais (~R$ 118/mês). */
export const AVG_MONTH = 118;
export const AVG_SOURCE = "Média de assinaturas digitais no Brasil: Bango, 2024";
/** Mesma pesquisa: 32% pagavam ao menos uma assinatura que não usavam. */
export const UNUSED_PCT = 32;
/** Vindi e Opinion Box, Relatório Assinaturas 2026 (1.040 pessoas): como pagam as assinaturas. */
export const PAY_SPLIT: Record<Payment, number> = { credit: 65, pix: 16, debit: 9, boleto: 5 };
export const PAY_SOURCE = "Vindi e Opinion Box, Relatório Assinaturas 2026";

/** Assinaturas digitais (academia fica de fora da comparação com a média, que é só de digitais). */
export const NON_DIGITAL = new Set(["Academia"]);

/** Aceita 44,90 · 44.90 · 1.234,56 · 1,234.56 · 1234.5 */
export const parseBRL = (raw: string) => {
  const t = raw.replace(/[^\d.,]/g, "");
  if (/^\d{1,3}(,\d{3})+\.\d{1,2}$/.test(t)) return Number(t.replace(/,/g, "")) || 0;
  if (t.includes(",")) return Number(t.replace(/\./g, "").replace(",", ".")) || 0;
  if (/^\d+\.\d{1,2}$/.test(t)) return Number(t) || 0;
  return Number(t.replace(/\./g, "")) || 0;
};

/** Serviços com plano família, duo ou perfis pra dividir. Fora daqui (ChatGPT, academia...) não sugerimos dividir. */
export const SHAREABLE = new Set([
  "Netflix", "Spotify", "YouTube Premium", "Amazon Prime", "Disney+", "HBO Max", "Globoplay", "Apple TV+", "Paramount+",
  "Crunchyroll", "Apple Music", "Deezer", "iCloud+", "Google One", "Duolingo Super",
]);
