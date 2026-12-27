import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { addDays, addMonths, cents, dateOf, dayIn, fixedDue, sumOf, type BizContract, type BizData, type BizEntry, type BizProfile, type BizTax, type OpenBill } from "./business";
import { isHoliday } from "./income";
import { laboreTax, simplesRate, type Annex } from "./pjTax";

/** Negócio de quem trabalha PJ: imposto, divisão da nota, férias e contratos. Funções puras, sem banco. */
export const FACTOR = 0.28;
const isPj = (d: BizData) => d.profile.kind === "pj";
const monthsFrom = (first: string, n: number) => Array.from({ length: n }, (_, i) => addMonths(first, i));
const days = (a: string, b: string) => Math.round((dateOf(b).getTime() - dateOf(a).getTime()) / 86_400_000);

/* ---------- contratos ---------- */

export const contractIn = (c: BizContract, month: string) => c.starts_on.slice(0, 7) <= month && (!c.ends_on || c.ends_on.slice(0, 7) >= month);
const activeIn = (d: BizData, month: string) => d.contracts.filter((c) => contractIn(c, month));
export const contractIncome = (d: BizData, month: string) => sumOf(activeIn(d, month), (c) => c.amount);

export const incomeMonths = (d: BizData, today: string) =>
  monthsFrom(today.slice(0, 7), 12).map((month) => ({ month, parts: activeIn(d, month), total: contractIncome(d, month) }));

/** Primeiro mês em que a renda dos contratos fica menor do que a de hoje. */
export const nextDrop = (d: BizData, today: string) => {
  const list = incomeMonths(d, today), at = list.findIndex((m) => m.total < list[0].total);
  if (at < 0) return null;
  const until = list[at - 1].month;
  return { until, month: list[at].month, total: list[at].total, ends: list[at - 1].parts.filter((c) => !contractIn(c, list[at].month)) };
};

/** Contratos que acabam em até 60 dias. */
export const endingSoon = (d: BizData, today: string) => {
  const total = contractIncome(d, today.slice(0, 7));
  return d.contracts.filter((c) => c.ends_on && c.ends_on >= today && c.ends_on <= addDays(today, 60)).sort((a, b) => a.ends_on!.localeCompare(b.ends_on!))
    .map((contract) => ({ contract, days: days(today, contract.ends_on!), share: total ? Math.round((Number(contract.amount) / total) * 100) : 0 }));
};

export const issueDateOf = (c: BizContract, month: string) => dayIn(month, c.issue_day);
/** Se o cliente paga num dia até o da nota, o pagamento é no mês seguinte. */
export const payDateOf = (c: BizContract, month: string) => dayIn(c.pay_day <= c.issue_day ? addMonths(month, 1) : month, c.pay_day);
/** Meses com nota para emitir: o de hoje e, se ficou para trás, o anterior. */
export const dueNotes = (d: BizData, c: BizContract, today: string) => {
  const now = today.slice(0, 7), first = d.profile.start_on.slice(0, 7);
  return [addMonths(now, -1), now].filter((m) => m >= first && contractIn(c, m) && !d.entries.some((e) => e.contract_id === c.id && e.contract_month === m));
};

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const raised = (amount: number, pct: number) => cents(Number(amount) * (1 + pct / 100));
/** Texto pronto para pedir a renovação ou o reajuste. */
export const renewalText = (c: BizContract, pct: number, today: string) => {
  const hi = c.contact?.trim() ? `Oi, ${c.contact.trim()}!` : "Oi!", value = brl(raised(c.amount, pct));
  // Valor novo demais não ajuda no pedido.
  const since = c.value_since && c.value_since.slice(0, 7) <= addMonths(today.slice(0, 7), -6) ? format(dateOf(c.value_since), "MMMM 'de' yyyy", { locale: ptBR }) : null;
  if (!c.ends_on) return since
    ? `${hi} O valor do nosso contrato é o mesmo desde ${since}. Quero conversar sobre um reajuste de ${pct}%, para ${value} por mês. Podemos conversar esta semana?`
    : `${hi} Quero conversar sobre um reajuste de ${pct}% no nosso contrato, para ${value} por mês. Podemos conversar esta semana?`;
  const end = format(dateOf(c.ends_on), "dd/MM", { locale: ptBR });
  return since
    ? `${hi} Nosso contrato vai até ${end} e o valor é o mesmo desde ${since}. Quero renovar com reajuste de ${pct}%, para ${value} por mês. Podemos conversar esta semana?`
    : `${hi} Nosso contrato vai até ${end}. Quero renovar com reajuste de ${pct}%, para ${value} por mês. Podemos conversar esta semana?`;
};

/* ---------- faturamento e fator R ---------- */

const issuedOn = (e: BizEntry) => e.sold_on ?? e.due_on;
/** Faturado no mês, pela data da nota: o do cadastro mais as notas emitidas a partir dele. */
export const issuedIn = (d: BizData, month: string) =>
  cents(Number(d.profile.billed_months[month] ?? 0) + sumOf(d.entries.filter((e) => e.kind === "in" && issuedOn(e) >= d.profile.start_on && issuedOn(e).slice(0, 7) === month), (e) => e.amount));

export const laboreFor = (p: BizProfile, month: string) => Number(p.payroll_months?.[month] ?? p.pro_labore ?? 0);
/** Ao mudar o pró-labore, os meses que já passaram ficam com o valor antigo. */
export const keepPayroll = (p: BizProfile, next: number, today: string) => {
  const old = Number(p.pro_labore ?? 0), out = { ...p.payroll_months }, now = today.slice(0, 7);
  if (next === old) return out;
  for (const m of monthsFrom(addMonths(now, -14), 14)) out[m] ??= old;
  delete out[now];
  return out;
};

/** Os 12 meses que contam para o imposto de um mês. Desde janeiro de 2027 o mês anterior fica de fora. */
export const taxWindow = (month: string) => monthsFrom(addMonths(month, month >= "2027-01" ? -13 : -12), 12);
const enough = (payroll: number, billed: number) => cents(payroll) >= cents(FACTOR * billed);

export type TaxView = {
  /** Alíquota de verdade, de 0 a 1. */
  rate: number; /** Pró-labore ÷ faturamento. null: não se aplica ou ainda não dá para saber. */ factor: number | null; annex: Annex | null;
  /** Receita em 12 meses usada para achar a faixa. */
  year: number;
  /** Meses da janela que a pessoa não informou. */
  missing: string[];
  /** Dois primeiros meses da empresa: 6%. */
  early: boolean;
  /** Nenhum mês informado: estimativa pelos contratos. */
  guess: boolean;
};
const typed = (p: BizProfile) => Math.round(Number(p.tax_rate ?? 0) * 100) / 10000;
export const taxOf = (d: BizData, month: string): TaxView => {
  const p = d.profile, none = { factor: null, annex: null, year: 0, missing: [], early: false, guess: false };
  if (p.tax_mode === "fixed") return { ...none, rate: typed(p) };
  const opened = p.opened_on?.slice(0, 7) ?? "";
  if (opened && month < addMonths(opened, 2)) return { ...none, rate: simplesRate("III", 0), annex: "III", early: true };
  const all = taxWindow(month).filter((m) => m >= opened), known = all.filter((m) => m in p.billed_months || p.start_on <= `${m}-01`), guess = !known.length;
  const billed = guess ? contractIncome(d, month) : known.reduce((t, m) => t + issuedIn(d, m), 0), payroll = guess ? laboreFor(p, month) : known.reduce((t, m) => t + laboreFor(p, m), 0);
  const annex: Annex = enough(payroll, billed) ? "III" : "V", year = cents((billed / (known.length || 1)) * 12);
  return { rate: simplesRate(annex, year), factor: billed ? payroll / billed : null, annex, year, missing: all.filter((m) => !known.includes(m)), early: false, guess };
};

/** DAS: dia 20 do mês seguinte ou o próximo dia útil. INSS: dia 20 ou o dia útil anterior. */
export const taxDueOn = (tax: BizTax, month: string) => {
  const next = addMonths(month, 1);
  if (tax === "das") return fixedDue({ due_day: 20, business_day: true }, next);
  let on = `${next}-20`;
  for (let x = dateOf(on); x.getDay() === 0 || x.getDay() === 6 || isHoliday(x); x = dateOf(on)) on = addDays(on, -1);
  return on;
};
const monthOnly = (month: string) => format(dateOf(`${month}-01`), "MMMM", { locale: ptBR });
const taxPaid = (d: BizData, tax: BizTax, month: string) => d.entries.some((e) => e.tax === tax && e.tax_month === month);

/** Impostos que o +Ctrl calcula e põe em A pagar até serem pagos. */
export const taxBills = (d: BizData, today: string, until: string): OpenBill[] => {
  if (!isPj(d)) return [];
  const out: OpenBill[] = [], opened = d.profile.opened_on?.slice(0, 7) ?? "";
  const add = (tax: BizTax, month: string, title: string, amount: number) => {
    const due_on = taxDueOn(tax, month);
    if (amount > 0 && due_on >= d.profile.start_on && due_on <= until && !taxPaid(d, tax, month)) out.push({ key: `${tax} ${month}`, title, detail: null, category: "Impostos", amount, due_on, late: due_on < today, month, tax });
  };
  for (let month = addMonths(d.profile.start_on.slice(0, 7), -1); `${addMonths(month, 1)}-01` <= until; month = addMonths(month, 1)) {
    if (month < opened) continue;
    const { inss, ir } = laboreTax(laboreFor(d.profile, month)), name = monthOnly(month);
    add("inss", month, ir ? `INSS e Imposto de Renda de ${name}` : `INSS de ${name}`, cents(inss + ir));
    add("das", month, `Imposto de ${name}`, cents(issuedIn(d, month) * taxOf(d, month).rate));
  }
  return out;
};

/** Imposto das notas que já foram pagas e só vence depois de `until`. */
export const taxAhead = (d: BizData, today: string, until: string) => {
  if (!isPj(d)) return 0;
  const got = d.entries.filter((e) => e.kind === "in" && e.paid_on && e.paid_on >= d.profile.start_on && e.paid_on <= today && issuedOn(e) >= d.profile.start_on);
  return sumOf([...new Set(got.map((e) => issuedOn(e).slice(0, 7)))].filter((m) => taxDueOn("das", m) > until && !taxPaid(d, "das", m)),
    (m) => sumOf(got.filter((e) => issuedOn(e).slice(0, 7) === m), (e) => e.amount) * taxOf(d, m).rate);
};

/* ---------- a nota dividida ---------- */

/** Contas fixas da empresa no mês, fora os impostos. */
export const companyCosts = (d: BizData, month: string) => {
  const list = d.fixed.filter((f) => f.category !== "Impostos" && f.start_month <= month && (!f.end_month || f.end_month >= month));
  return { total: sumOf(list, (f) => f.amount), count: list.length };
};

export type Split = {
  tax: number; rate: number; inss: number; ir: number; costs: number;
  /** A guardar: férias mais 13º. */ save: number; vacation: number; thirteenth: number;
  /** O que é da pessoa: pró-labore líquido mais lucro. */ mine: number; labore: number; profit: number;
  /** Quanto falta quando a nota não paga nem os custos. */ short: number;
  /** Parte da renda que os clientes pagam também no mês de férias. */ paidShare: number;
};
/** Onze notas por ano pagam 12 meses, o 13º e o mês sem nota. */
const split = (total: number, rate: number, labore: number, costs: number, paidShare: number): Split => {
  const tax = cents(total * rate), { inss, ir } = laboreTax(labore), after = total - tax, fixed = inss + ir + costs, rest = cents(after - fixed);
  const mine = Math.min(Math.max(0, cents(((11 + paidShare) * after - 12 * fixed) / 13)), Math.max(0, rest)), save = Math.max(0, cents(rest - mine));
  const vacation = Math.min(save, Math.max(0, cents((mine + fixed - paidShare * after) / 11))), own = Math.min(mine, cents(labore - inss - ir));
  return { tax, rate, inss, ir, costs, save, vacation, thirteenth: cents(save - vacation), mine, labore: own, profit: cents(mine - own), short: Math.max(0, -rest), paidShare };
};
const paidShareIn = (d: BizData, month: string) => {
  const total = contractIncome(d, month);
  return total ? sumOf(activeIn(d, month).filter((c) => c.paid_break), (c) => c.amount) / total : 0;
};
/** Divisão de uma nota de valor `total` pelos números de hoje. */
export const usualSplit = (d: BizData, total: number, today: string) => {
  const now = today.slice(0, 7);
  return split(total, taxOf(d, now).rate, laboreFor(d.profile, now), companyCosts(d, now).total, paidShareIn(d, now));
};

export type NoteView = Split & { month: string; /** Paga, para receber, ou só prevista nos contratos. */ state: "paid" | "waiting" | "expected"; on: string | null; total: number; /** Ainda não pago. */ open: number; costsCount: number };
export const noteView = (d: BizData, today: string): NoteView | null => {
  const now = today.slice(0, 7), notes = [0, 1, 2].map((n) => {
    const month = addMonths(now, -n);
    return { month, list: d.entries.filter((e) => e.kind === "in" && issuedOn(e).slice(0, 7) === month) };
  }).filter((x) => x.list.length);
  const isPaid = (e: BizEntry) => !!e.paid_on && e.paid_on <= today;
  const paid = notes.find((x) => x.list.some(isPaid)), found = paid ?? notes[0], month = found?.month ?? now;
  const total = found ? sumOf(found.list, (e) => e.amount) : contractIncome(d, now);
  if (!total) return null;
  const costs = companyCosts(d, now), unpaid = found?.list.filter((e) => !isPaid(e)) ?? [];
  return {
    ...split(total, taxOf(d, month).rate, laboreFor(d.profile, month), costs.total, paidShareIn(d, month)), month, total, costsCount: costs.count,
    state: paid ? "paid" : found ? "waiting" : "expected", open: sumOf(unpaid, (e) => e.amount),
    on: paid ? paid.list.filter(isPaid).map((e) => e.paid_on!).sort().at(-1)! : unpaid.map((e) => e.due_on).sort()[0] ?? null,
  };
};

/* ---------- férias e 13º ---------- */

export const savedIn = (d: BizData) => {
  const vacation = sumOf(d.saves, (s) => s.vacation), thirteenth = sumOf(d.saves, (s) => s.thirteenth);
  return { vacation, thirteenth, total: cents(vacation + thirteenth) };
};

export const breakView = (d: BizData, today: string) => {
  const now = today.slice(0, 7), base = contractIncome(d, now) || noteView(d, today)?.total || 0;
  if (!base) return null;
  const s = usualSplit(d, base, today), saved = savedIn(d), after = base - s.tax;
  /** O que falta entrar num mês parado: a parte da pessoa e as contas que chegam mesmo sem nota. */
  const cost = Math.max(0, cents(s.mine + s.inss + s.ir + s.costs - s.paidShare * after));
  const daysFor = (n: number) => { const has = saved.vacation + n * s.vacation; return cost <= 0 ? 30 : Math.max(0, Math.min(30, Math.floor(has / (cost / 30) + 1e-3))); };
  const done = d.saves.some((x) => x.month === now), nextMonth = done ? addMonths(now, 1) : now;
  const missing = daysFor(0) >= 30 ? 0 : s.vacation ? Math.ceil((cost - saved.vacation) / s.vacation - 1e-3) : null;
  return {
    base, cost, days: daysFor(0), saved, split: s, nextMonth, next: { vacation: s.vacation, thirteenth: s.thirteenth }, thirteenthGoal: s.mine,
    /** Mês em que os 30 dias ficam pagos. null: já estão, ou não dá para prever. */
    full: missing ? addMonths(nextMonth, missing - 1) : null,
    /** Dias pagos se a folga for em cada um dos próximos seis meses. */
    months: monthsFrom(addMonths(now, 1), 6).map((month, i) => ({ month, days: daysFor(i + (done ? 0 : 1)) })),
  };
};

/* ---------- pró-labore ---------- */

const up = (n: number) => Math.max(0, Math.ceil(n * 100 - 1e-6) / 100);
/** Doze meses até hoje. O mês atual vale o maior entre as notas emitidas e os contratos. */
const lastYear = (d: BizData, today: string) => {
  const now = today.slice(0, 7), p = d.profile, opened = p.opened_on?.slice(0, 7) ?? "";
  const months = monthsFrom(addMonths(now, -11), 12).filter((m) => m >= opened && (m === now || m in p.billed_months || p.start_on <= `${m}-01`));
  const billed = months.reduce((t, m) => t + (m === now ? Math.max(issuedIn(d, m), contractIncome(d, m)) : issuedIn(d, m)), 0);
  return { n: months.length, billed: cents(billed), payroll: sumOf(months, (m) => laboreFor(p, m)) };
};
export const laboreAdvice = (d: BizData, today: string) => {
  const { n, billed, payroll } = lastYear(d, today);
  if (d.profile.tax_mode === "fixed" || !billed) return null;
  const month = billed / n, year = month * 12;
  return {
    billed, payroll, factor: payroll / billed,
    /** Quanto ainda cabe em notas extras sem sair dos 28%. */
    room: Math.max(0, Math.floor((payroll / FACTOR - billed) * 100 + 1e-6) / 100),
    /** Quanto falta de pró-labore, somando os 12 meses, para chegar aos 28%. */
    need: up(FACTOR * billed - payroll),
    /** Quanto o imposto do mês sobe abaixo dos 28%. */
    jump: cents(month * (simplesRate("V", year) - simplesRate("III", year))),
    raiseFor: (extra: number) => up(FACTOR * (billed + extra) - payroll),
  };
};
/** Imposto e INSS de um mês se o pró-labore for sempre `labore`. */
export const simulateLabore = (d: BizData, today: string, labore: number) => {
  const { n, billed } = lastYear(d, today), month = billed / n, { inss, ir } = laboreTax(labore), fixed = d.profile.tax_mode === "fixed";
  const annex: Annex | null = fixed ? null : enough(labore, month) ? "III" : "V", rate = annex ? simplesRate(annex, month * 12) : typed(d.profile);
  const das = cents(month * rate);
  return { month: cents(month), das, rate, annex, inss, ir, total: cents(das + inss + ir), factor: month ? labore / month : null };
};
