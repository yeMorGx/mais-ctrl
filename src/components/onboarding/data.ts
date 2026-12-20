/* Catalog and answers for the "Start free" onboarding. */

export type Catalog = { name: string; price: number };

/** Valores sugeridos (plano mais comum). A pessoa ajusta no passo seguinte. */
export const CATALOG: Catalog[] = [
  { name: "Netflix", price: 17.99 },
  { name: "Spotify", price: 11.99 },
  { name: "YouTube Premium", price: 13.99 },
  { name: "Amazon Prime", price: 14.99 },
  { name: "Disney+", price: 11.99 },
  { name: "HBO Max", price: 16.99 },
  { name: "Hulu", price: 9.99 },
  { name: "Apple TV+", price: 12.99 },
  { name: "Paramount+", price: 7.99 },
  { name: "Crunchyroll", price: 7.99 },
  { name: "Apple Music", price: 10.99 },
  { name: "Deezer", price: 11.99 },
  { name: "iCloud+", price: 2.99 },
  { name: "Google One", price: 9.99 },
  { name: "ChatGPT Plus", price: 20 },
  { name: "PlayStation Plus", price: 9.99 },
  { name: "Duolingo Super", price: 6.99 },
  { name: "Uber One", price: 9.99 },
  { name: "Gym", price: 49.99 },
];

export const FREE_LIMIT = 5;

export type Focus = "assinaturas" | "fatura" | "parcelas" | "dividas" | "tudo";
export type Payment = "credit" | "debit" | "pix" | "boleto";
export type Sharing = "sozinho" | "casal" | "grupo";
export type Income = "ate2" | "2a4" | "4a7" | "7a12" | "12mais" | "nao";
export type Invest = "regular" | "asvezes" | "nao" | "quero";

/** Monthly take-home pay ranges in USD. mid is the middle of the range, used only for rough numbers. */
export const INCOME: { id: Income; label: string; mid: number | null }[] = [
  { id: "ate2", label: "Up to $2,000", mid: 1500 },
  { id: "2a4", label: "$2,000 to $4,000", mid: 3000 },
  { id: "4a7", label: "$4,000 to $7,000", mid: 5500 },
  { id: "7a12", label: "$7,000 to $12,000", mid: 9500 },
  { id: "12mais", label: "Over $12,000", mid: 15000 },
  { id: "nao", label: "Prefer not to say", mid: null },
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

/** Next date (YYYY-MM-DD) on which the given day of the month falls. */
export const nextDate = (day: number, from = new Date()) => {
  const y = from.getFullYear();
  const m = from.getMonth();
  const clamp = (yy: number, mm: number) => Math.min(day, new Date(yy, mm + 1, 0).getDate());
  let d = new Date(y, m, clamp(y, m));
  if (d < new Date(y, m, from.getDate())) d = new Date(y, m + 1, clamp(y, m + 1));
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/* ---------- survey numbers used in comparisons (always shown with their source) ---------- */

/** CNET annual subscription survey (reported by WFSB, 16 Jul 2026): $111 a month, $1,332 a year on subscriptions. */
export const AVG_MONTH = 111;
export const AVG_SOURCE = "Average US subscription spend: CNET annual subscription survey, 2026";
/** Same survey: about $252 a year is spent on subscriptions people do not use. */
export const UNUSED_YEAR = 252;
export const UNUSED_SOURCE = "CNET annual subscription survey, 2026";

/** Digital subscriptions. The gym is left out of the average comparison, which covers digital subscriptions only. */
export const NON_DIGITAL = new Set(["Gym"]);

/** Aceita 44,90 · 44.90 · 1.234,56 · 1234.5 */
export const parseBRL = (raw: string) => {
  const t = raw.replace(/[^\d.,]/g, "");
  if (t.includes(",")) return Number(t.replace(/\./g, "").replace(",", ".")) || 0;
  if (/^\d+\.\d{1,2}$/.test(t)) return Number(t) || 0;
  return Number(t.replace(/\./g, "")) || 0;
};

/** Services with a family, duo or multi-profile plan. Outside this list (ChatGPT, gym...) we do not suggest splitting. */
export const SHAREABLE = new Set([
  "Netflix", "Spotify", "YouTube Premium", "Amazon Prime", "Disney+", "HBO Max", "Hulu", "Apple TV+", "Paramount+",
  "Crunchyroll", "Apple Music", "Deezer", "iCloud+", "Google One", "Duolingo Super",
]);
