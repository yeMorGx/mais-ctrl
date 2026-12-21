/** Contas da carteira por lançamentos: posição, lucro, proventos, evolução mensal e rentabilidade. Sem banco nem tela. */
import type { AssetDividend, HistoryPoint } from "./assets";
import { investedOf, typeInfo, type Investment, type Valued } from "./investments";

export type Trade = {
  id: string; investment_id: string; side: "buy" | "sell"; traded_on: string; quantity: number; price: number; fees: number; estimated: boolean; created_at?: string;
};
export type TradeDraft = Pick<Trade, "side" | "traded_on" | "quantity" | "price" | "fees">;
/** Compra e venda por quantidade: ações, FIIs, ETFs, BDRs e cripto. O resto é valor aplicado. */
export const usesTrades = (type: string) => ["market", "crypto"].includes(typeInfo(type).pricing);

const sorted = (trades: Trade[]) => [...trades].sort((a, b) =>
  a.traded_on.localeCompare(b.traded_on) || (a.side === b.side ? 0 : a.side === "buy" ? -1 : 1) || (a.created_at ?? "").localeCompare(b.created_at ?? ""));

export type Position = { qty: number; cost: number; realized: number; bought: number };
/** Posição no fim do dia. Custo médio: compra soma com as taxas; venda tira pelo preço médio. Mesma regra do banco. */
export const positionAt = (trades: Trade[], day = "9999-12-31"): Position => {
  const p: Position = { qty: 0, cost: 0, realized: 0, bought: 0 };
  for (const t of sorted(trades)) {
    if (t.traded_on > day) break;
    const [q, gross, fees] = [Number(t.quantity), Number(t.quantity) * Number(t.price), Number(t.fees)];
    if (t.side === "buy") { p.qty += q; p.cost += gross + fees; p.bought += gross + fees; continue; }
    const out = p.qty > 0 ? p.cost * Math.min(1, q / p.qty) : 0;
    p.realized += gross - fees - out; p.cost -= out; p.qty = Math.max(0, p.qty - q);
  }
  if (p.qty < 1e-9) { p.qty = 0; p.cost = 0; }
  return p;
};

/** A venda cabe no que a pessoa tinha? Vale também para as vendas que vêm depois. */
export const oversold = (trades: Trade[]) => {
  let q = 0;
  for (const t of sorted(trades)) { q += t.side === "buy" ? Number(t.quantity) : -Number(t.quantity); if (q < -1e-9) return true; }
  return false;
};

export type Income = { symbol: string; label: string; day: string; amount: number; paid: boolean };
/** Proventos de um ativo pela quantidade na data com. Valores brutos, como a empresa anuncia. */
export const incomeOf = (symbol: string, trades: Trade[], dividends: AssetDividend[], today: string): Income[] =>
  dividends.flatMap((d) => {
    const right = d.exDate ?? d.paymentDate;
    if (!right || right > today) return [];
    const qty = positionAt(trades, right).qty;
    if (qty <= 0) return [];
    const day = d.paymentDate ?? right;
    return [{ symbol, label: d.label, day, amount: qty * d.rate, paid: day <= today }];
  });

const DAY = 86_400_000;
const time = (iso: string) => Date.parse(`${iso}T12:00:00Z`);
export const addMonths = (month: string, by: number) => {
  const i = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + by;
  return `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`;
};
const lastDay = (month: string) => { const [y, m] = month.split("-").map(Number); return `${month}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, "0")}`; };

/** Último preço conhecido até o dia. Muito antes do primeiro ponto, não há preço. */
export const priceAt = (history: HistoryPoint[] | undefined, day: string): number | null => {
  if (!history?.length) return null;
  const end = time(day) + DAY / 2;
  let found: number | null = null;
  for (const p of history) { if (p.t > end) break; found = p.c; }
  // Histórico que começa poucos dias depois (fim de semana, feriado): vale o primeiro preço.
  return found ?? (history[0].t - end <= 7 * DAY ? history[0].c : null);
};

/** Quando o ativo entrou na carteira. */
export const startOf = (i: Investment & { created_at?: string }, trades: Trade[]) =>
  (usesTrades(i.type) ? sorted(trades)[0]?.traded_on : i.start_date ?? undefined) ?? i.created_at?.slice(0, 10) ?? null;

type Asset = Valued & { created_at?: string };
/** Aplicado e valor de um ativo em um dia. Renda fixa cresce por igual entre a aplicação e hoje (estimativa). */
export const assetAt = (i: Asset, trades: Trade[], history: HistoryPoint[] | undefined, day: string, today: string) => {
  if (usesTrades(i.type)) {
    const p = positionAt(trades, day);
    if (p.qty === 0) return { cost: 0, value: 0 };
    const price = day >= today ? (Number(i.quantity) > 0 ? i.value / Number(i.quantity) : null) : priceAt(history, day);
    return { cost: p.cost, value: price == null ? p.cost : p.qty * price };
  }
  const start = startOf(i, []);
  if (start && start > day) return { cost: 0, value: 0 };
  const cost = investedOf(i) || i.value;
  if (day >= today || !start || cost <= 0 || i.value <= 0) return { cost, value: day >= today ? i.value : cost };
  const total = Math.max(DAY, time(today) - time(start));
  return { cost, value: cost * Math.pow(i.value / cost, Math.min(1, (time(day) - time(start)) / total)) };
};

export type MonthPoint = { month: string; cost: number; gain: number; value: number };
/** Um ponto por mês (fim do mês; o atual é hoje), desde a primeira aplicação e no máximo `months` meses. */
export const evolution = (items: Asset[], tradesOf: (id: string) => Trade[], historyOf: (i: Asset) => HistoryPoint[] | undefined, today: string, months: number): MonthPoint[] => {
  const first = items.map((i) => startOf(i, tradesOf(i.id))).filter((d): d is string => !!d).sort()[0];
  if (!first) return [];
  const now = today.slice(0, 7);
  let month = addMonths(now, 1 - months);
  if (first.slice(0, 7) > month) month = first.slice(0, 7);
  const out: MonthPoint[] = [];
  for (; month <= now; month = addMonths(month, 1)) {
    const day = month === now ? today : lastDay(month);
    const sum = items.reduce((s, i) => { const a = assetAt(i, tradesOf(i.id), historyOf(i), day, today); return { cost: s.cost + a.cost, value: s.value + a.value }; }, { cost: 0, value: 0 });
    out.push({ month, cost: sum.cost, gain: sum.value - sum.cost, value: sum.value });
  }
  return out;
};

export type Result = { value: number; cost: number; capital: number; realized: number; income: number; profit: number; bought: number; changePct: number | null; returnPct: number | null };
/**
 * Resultado de um conjunto de ativos.
 * Variação: só o que ainda está na carteira, preço de hoje contra o custo.
 * Rentabilidade: lucro completo (valorização + vendas + proventos) sobre tudo que foi aplicado.
 */
export const resultOf = (items: Asset[], tradesOf: (id: string) => Trade[], incomes: (i: Asset) => Income[]): Result => {
  const r = { value: 0, cost: 0, realized: 0, income: 0, bought: 0 };
  for (const i of items) {
    r.value += i.value;
    r.income += incomes(i).filter((x) => x.paid).reduce((s, x) => s + x.amount, 0);
    if (usesTrades(i.type)) { const p = positionAt(tradesOf(i.id)); r.cost += p.cost; r.realized += p.realized; r.bought += p.bought; }
    else { const c = investedOf(i) || i.value; r.cost += c; r.bought += c; }
  }
  const capital = r.value - r.cost;
  const profit = capital + r.realized + r.income;
  return { ...r, capital, profit, changePct: r.cost > 0 ? (capital / r.cost) * 100 : null, returnPct: r.bought > 0 ? (profit / r.bought) * 100 : null };
};

/**
 * Rentabilidade dos últimos 12 meses (Dietz modificado: desconta o que entrou e saiu, pelo tempo que ficou).
 * Só existe para quem investe há mais de 12 meses; antes disso é igual à total.
 */
export const last12Return = (items: Asset[], tradesOf: (id: string) => Trade[], historyOf: (i: Asset) => HistoryPoint[] | undefined, incomes: (i: Asset) => Income[], today: string): number | null => {
  const from = `${Number(today.slice(0, 4)) - 1}${today.slice(4)}`.replace("-02-29", "-02-28");
  const starts = items.map((i) => startOf(i, tradesOf(i.id))).filter((d): d is string => !!d).sort();
  if (!starts.length || starts[0] >= from) return null;
  const span = time(today) - time(from);
  let [begin, end, flow, weighted, income] = [0, 0, 0, 0, 0];
  for (const i of items) {
    const trades = tradesOf(i.id);
    begin += assetAt(i, trades, historyOf(i), from, today).value;
    end += i.value;
    income += incomes(i).filter((x) => x.paid && x.day > from).reduce((s, x) => s + x.amount, 0);
    const flows = usesTrades(i.type)
      ? trades.filter((t) => t.traded_on > from && t.traded_on <= today).map((t) => ({ day: t.traded_on, v: t.side === "buy" ? t.quantity * t.price + Number(t.fees) : -(t.quantity * t.price - Number(t.fees)) }))
      : (startOf(i, []) ?? "") > from ? [{ day: startOf(i, [])!, v: investedOf(i) || i.value }] : [];
    for (const f of flows) { flow += f.v; weighted += f.v * ((time(today) - time(f.day)) / span); }
  }
  const base = begin + weighted;
  return base > 0 ? ((end - begin - flow + income) / base) * 100 : null;
};
