import { addMonths, cents, sumOf, type BizData } from "./business";

/** Teto anual do MEI (Lei Complementar 238/2026). Depois do último ano da lista vale o último valor. */
export const MEI_CEILING: Record<number, number> = { 2026: 81000, 2027: 110000, 2028: 140000 };
type RevenueDate = "paid_on" | "sold_on";
/** Quando a venda conta no faturamento. Trocar aqui se o contador disser que é pela data da venda. */
export const REVENUE_ON = "paid_on" as RevenueDate;

const YEARS = Object.keys(MEI_CEILING).map(Number);
const yearly = (year: number) => MEI_CEILING[Math.min(Math.max(year, Math.min(...YEARS)), Math.max(...YEARS))];
/** No ano da abertura o teto é proporcional aos meses, contando o de abertura. */
export const ceilingFor = (year: number, openedOn: string | null) => {
  const full = yearly(year);
  return openedOn && Number(openedOn.slice(0, 4)) === year ? cents((full / 12) * (13 - Number(openedOn.slice(5, 7)))) : full;
};

/** Faturado em um mês: o que a pessoa informou no cadastro mais os lançamentos. */
export const billedIn = (d: BizData, month: string, on: RevenueDate = REVENUE_ON) =>
  cents(Number(d.profile.billed_months[month] ?? 0) + sumOf(d.entries.filter((e) => e.kind === "in" && e[on]?.slice(0, 7) === month), (e) => e.amount));

export type CeilingView = {
  year: number; ceiling: number; billed: number; left: number;
  /** Doze meses, somados desde janeiro. `forecast` inclui a previsão; mês futuro tem `billed` zero. */
  bars: { month: string; billed: number; forecast: number }[];
  /** Meses do ano, até hoje, que a pessoa não informou. Enquanto houver, o total é menor do que o real e não há previsão. */
  missing: string[];
  /** Média dos 3 últimos meses fechados. null: ainda não dá para prever. */
  average: number | null; yearEnd: number | null; over: number; passesIn: string | null; safePerMonth: number | null;
};

export const ceilingView = (d: BizData, today: string): CeilingView => {
  const now = today.slice(0, 7), year = Number(today.slice(0, 4)), opened = d.profile.opened_on?.slice(0, 7) ?? "";
  const ceiling = ceilingFor(year, d.profile.opened_on);
  const known = (month: string) => month >= opened && (month in d.profile.billed_months || d.profile.start_on <= `${month}-01`);
  const last = [3, 2, 1].map((n) => addMonths(now, -n));
  const mean = last.every(known) ? last.reduce((t, m) => t + billedIn(d, m), 0) / 3 : null;

  const months = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, "0")}`);
  const missing = months.filter((m) => m <= now && m >= opened && !known(m)), guess = missing.length ? null : mean;
  let done = 0, ahead = 0;
  const bars = months.map((month) => {
    const billed = month <= now ? billedIn(d, month) : 0;
    done += billed;
    ahead += month < now ? billed : Math.max(billed, guess ?? 0);
    return { month, billed: month <= now ? cents(done) : 0, forecast: cents(guess === null ? done : ahead) };
  });
  const billed = cents(done), end = guess === null ? null : cents(ahead);
  const closed = months.filter((m) => m < now).reduce((t, m) => t + billedIn(d, m), 0), rest = 12 - Number(now.slice(5));
  return {
    year, ceiling, billed, left: Math.max(0, cents(ceiling - billed)), bars, missing,
    average: mean === null ? null : cents(mean), yearEnd: end, over: Math.max(0, cents((end ?? billed) - ceiling)),
    passesIn: bars.find((b) => b.forecast > ceiling)?.month ?? null,
    safePerMonth: guess === null || !rest ? null : Math.max(0, cents((ceiling - closed - Math.max(guess, billedIn(d, now))) / rest)),
  };
};
