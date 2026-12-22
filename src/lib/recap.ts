/** Recap do ano: junta as fotos mensais (recap_months) em números. Contas puras, sem banco nem tela. */
import { subscriptionIn } from "./cardMonth";
import { readSetup, usualTotal } from "./income";
import type { Investment } from "./investments";
import { monthCharges, type ChargeKind, type MonthSources } from "./monthTotal";
import { usesTrades, type Trade } from "./wallet";

export const RECAP_YEAR = 2027;
/** Dia em que o recap abre para todo mundo e o último dia em que o aviso aparece no painel. */
export const RECAP_OPENS = "2027-12-15";
export const RECAP_ENDS = "2028-01-31";
/** Com menos meses que isso o recap não diz muito e não aparece. */
export const RECAP_MIN_MONTHS = 3;

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const recapOpen = (now: Date) => iso(now) >= RECAP_OPENS;
export const recapInvite = (now: Date) => recapOpen(now) && iso(now) <= RECAP_ENDS;

/** O que a rotina diária grava em recap_months.data. */
export type RecapData = MonthSources & {
  salary: unknown;
  investments: Investment[];
  trades: Pick<Trade, "investment_id" | "side" | "traded_on" | "quantity" | "price" | "fees">[];
  dreams: { name: string; amount: number; on: string }[];
};
export type RecapSnapshot = { month: string; data: Partial<RecapData> };

export type RecapSub = { name: string; website: string | null; total: number; charges: number };
export type Recap = {
  year: number;
  months: { month: string; spent: number; income: number | null; invested: number; wealth: number }[];
  charges: number;
  spent: { total: number; kinds: { kind: ChargeKind; total: number }[]; most: { month: string; total: number } | null; least: { month: string; total: number } | null };
  subs: { total: number; count: number; charges: number; top: RecapSub[]; raised: { name: string; website: string | null; from: number; to: number } | null; cancelled: { names: string[]; monthly: number } | null };
  purchases: { total: number; count: number; stores: { store: string; count: number; total: number }[] } | null;
  /** Só com renda cadastrada; `months` diz quantos meses entraram na conta. */
  saved: { total: number; income: number; pct: number; months: number; positive: number } | null;
  invested: { total: number; from: number; to: number } | null;
  dreams: { total: number; list: { name: string; total: number }[] } | null;
};

const cents = (n: number) => Math.round(n * 100) / 100;
const sum = (l: number[]) => cents(l.reduce((a, b) => a + b, 0));
const plain = (s: string) => s.trim().toLowerCase();
const full = (d: Partial<RecapData>): RecapData => ({
  subscriptions: [], payments: [], bills: [], installments: [], purchases: [], fixed: [], fixedMonths: [], financings: [], loans: [], debts: [],
  salary: null, investments: [], trades: [], dreams: [], ...Object.fromEntries(Object.entries(d).filter(([, v]) => v != null)),
});

/** `openMonth` ("2027-12"): mês que ainda não fechou. Ele soma no total, mas não disputa o "mais barato". */
export const buildRecap = (snapshots: RecapSnapshot[], year = RECAP_YEAR, openMonth?: string): Recap => {
  const list = snapshots.filter((s) => s.month.startsWith(`${year}-`)).sort((a, b) => a.month.localeCompare(b.month)).map((s) => ({ month: `${s.month.slice(0, 7)}-01`, data: full(s.data) }));

  const kinds = new Map<ChargeKind, number>();
  const subs = new Map<string, RecapSub>();
  const prices = new Map<string, { name: string; website: string | null; from: number; to: number }>();
  const stores = new Map<string, { store: string; count: number; total: number }>();
  const dreams = new Map<string, number>();
  let charges = 0, bought = 0;
  let before: Investment[] | null = null;

  const months = list.map(({ month, data }) => {
    const all = monthCharges(data, month);
    charges += all.length;
    for (const c of all) kinds.set(c.kind, (kinds.get(c.kind) ?? 0) + c.value);

    // Assinaturas à parte: as que caem no cartão já estão dentro da fatura e não aparecem em `all`.
    for (const s of data.subscriptions) {
      const value = s.renewal_date ? subscriptionIn({ website: null, card_id: null, next_value: null, ...s, created_at: null }, month) : null;
      if (value == null || (s.trial_end_date && s.trial_end_date.slice(0, 7) > month.slice(0, 7))) continue;
      const row = subs.get(plain(s.name)) ?? { name: s.name, website: s.website ?? null, total: 0, charges: 0 };
      subs.set(plain(s.name), { ...row, total: row.total + value, charges: row.charges + 1 });
      const p = prices.get(s.id);
      prices.set(s.id, { name: s.name, website: s.website ?? null, from: p?.from ?? value, to: value });
    }
    for (const p of data.purchases) {
      const row = stores.get(plain(p.store)) ?? { store: p.store, count: 0, total: 0 };
      stores.set(plain(p.store), { ...row, count: row.count + 1, total: row.total + Number(p.amount) });
      bought += 1;
    }
    for (const d of data.dreams) dreams.set(d.name, (dreams.get(d.name) ?? 0) + Number(d.amount));

    // Investido no mês: compras menos vendas; no que não tem lançamento, o quanto o valor aplicado mudou.
    let invested = data.trades.reduce((t, x) => t + (x.side === "buy" ? 1 : -1) * Number(x.quantity) * Number(x.price) + Number(x.fees || 0) * (x.side === "buy" ? 1 : -1), 0);
    for (const i of data.investments) {
      if (usesTrades(i.type)) continue;
      const old = before?.find((x) => x.id === i.id);
      if (old) invested += Number(i.invested_amount) - Number(old.invested_amount);
      else if (before ? !i.start_date || i.start_date.startsWith(`${year}-`) : i.start_date?.startsWith(`${year}-`)) invested += Number(i.invested_amount);
    }
    before = data.investments;

    const setup = readSetup(data.salary);
    return {
      month, spent: sum(all.map((c) => c.value)), income: setup ? setup.months[month.slice(0, 7)] ?? usualTotal(setup) : null,
      invested: cents(invested), wealth: sum(data.investments.map((i) => Number(i.current_amount) || 0)),
    };
  });

  const paid = months.filter((m) => m.spent > 0).sort((a, b) => b.spent - a.spent);
  const closed = paid.filter((m) => m.month.slice(0, 7) !== openMonth);
  const edge = (m?: { month: string; spent: number }) => (m ? { month: m.month, total: m.spent } : null);

  const top = [...subs.values()].map((s) => ({ ...s, total: cents(s.total) })).sort((a, b) => b.total - a.total);
  const raised = [...prices.values()].filter((p) => p.to > p.from).sort((a, b) => (b.to - b.from) - (a.to - a.from))[0] ?? null;
  // Cancelada: existia em algum mês e não está mais na última foto. Quem trocou de cadastro com o mesmo nome não conta.
  const lastSubs = list.at(-1)?.data.subscriptions ?? [];
  const now = new Set(lastSubs.flatMap((s) => [s.id, plain(s.name)]));
  const gone = new Map<string, { name: string; monthly: number }>();
  for (const { data } of list) for (const s of data.subscriptions) {
    if (now.has(s.id) || now.has(plain(s.name))) continue;
    const every = { annual: 12, yearly: 12, semiannual: 6, quarterly: 3 }[s.frequency] ?? 1;
    gone.set(s.id, { name: s.name, monthly: (Number(s.value) * ({ weekly: 4, daily: 30 }[s.frequency] ?? 1)) / every });
  }

  const earning = months.filter((m) => m.income != null && m.income > 0);
  const income = sum(earning.map((m) => m.income!));
  const saved = sum(earning.map((m) => m.income! - m.spent));
  const investedTotal = sum(months.map((m) => m.invested));
  const [from, to] = [months[0]?.wealth ?? 0, months.at(-1)?.wealth ?? 0];
  const dreamList = [...dreams].map(([name, total]) => ({ name, total: cents(total) })).sort((a, b) => b.total - a.total);

  return {
    year, months, charges,
    spent: {
      total: sum(months.map((m) => m.spent)), most: edge(paid[0]), least: closed.length > 1 ? edge(closed.at(-1)) : null,
      kinds: [...kinds].map(([kind, total]) => ({ kind, total: cents(total) })).filter((k) => k.total > 0).sort((a, b) => b.total - a.total),
    },
    subs: {
      total: sum(top.map((s) => s.total)), count: top.length, charges: top.reduce((n, s) => n + s.charges, 0), top, raised,
      cancelled: gone.size ? { names: [...gone.values()].map((g) => g.name), monthly: sum([...gone.values()].map((g) => g.monthly)) } : null,
    },
    purchases: bought ? { count: bought, total: sum([...stores.values()].map((s) => s.total)), stores: [...stores.values()].map((s) => ({ ...s, total: cents(s.total) })).sort((a, b) => b.total - a.total) } : null,
    saved: earning.length ? { total: saved, income, pct: Math.round((saved / income) * 100), months: earning.length, positive: earning.filter((m) => m.income! > m.spent).length } : null,
    invested: investedTotal !== 0 || to > 0 ? { total: investedTotal, from, to } : null,
    dreams: dreamList.length ? { total: sum(dreamList.map((d) => d.total)), list: dreamList } : null,
  };
};
