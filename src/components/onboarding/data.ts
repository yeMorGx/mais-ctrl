/* Catálogo e respostas do onboarding do "Começar grátis". */

export type Catalog = { name: string; price: number };

/** Valores sugeridos (plano mais comum). A pessoa ajusta no passo seguinte. */
export const CATALOG: Catalog[] = [
  { name: "Netflix", price: 44.9 },
  { name: "Spotify", price: 21.9 },
  { name: "YouTube Premium", price: 24.9 },
  { name: "Amazon Prime", price: 19.9 },
  { name: "Disney+", price: 46.9 },
  { name: "Max", price: 29.9 },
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

export type PickedSub = { name: string; value: number; day: number };

export type OnboardingAnswers = {
  focus: Focus | null;
  subs: PickedSub[];
  payment: Payment | null;
  sharing: Sharing | null;
  remindDays: number | null;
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
