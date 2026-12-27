import { isHoliday } from "./income";
import { isoDay } from "./runs";
import { savedIn, taxAhead, taxBills } from "./businessPj";

/** Meu negócio: contas do caixa. Funções puras, sem banco. Datas em "aaaa-mm-dd", meses em "aaaa-mm". */
export type BizProfile = {
  user_id: string; name: string; trade: string | null; kind: "mei" | "pj" | "outro"; opened_on: string | null;
  /** Dia em que a pessoa informou o saldo. O caixa só conta o que veio a partir daí. */
  start_on: string; start_balance: number; reserve: number;
  /** Faturado em meses anteriores ao +Ctrl, digitado no cadastro. */
  billed_months: Record<string, number>;
  /** Fim da mensagem de cobrança: chave Pix, por exemplo. */
  charge_note: string | null;
  /** A renda já cadastrada no Meu espaço é este mesmo dinheiro. */
  same_income: boolean;
  /** Só PJ: pró-labore de hoje e, por mês, os que foram diferentes. */
  pro_labore?: number; payroll_months?: Record<string, number>;
  /** Só PJ: Simples pelo fator R, ou uma alíquota passada pelo contador (em %). */
  tax_mode?: "fator_r" | "fixed"; tax_rate?: number | null;
};
export type BizContract = {
  id: string; client: string; contact: string | null; phone: string | null; amount: number;
  /** Desde quando o valor é este. */
  value_since: string | null; starts_on: string; /** Vazio: sem prazo para acabar. */ ends_on: string | null; notice_days: number | null;
  /** Dia de emitir a nota e dia em que o cliente paga. */
  issue_day: number; pay_day: number; /** O cliente paga também o mês de férias. */ paid_break: boolean;
};
/** Guardado para férias e 13º. Valor negativo é uso. `month`: o mês a que o dinheiro se refere; vazio, avulso. */
export type BizSave = { id: string; month: string | null; saved_on: string; vacation: number; thirteenth: number };
export type BizTax = "das" | "inss";
export type BizEntry = {
  id: string; kind: "in" | "out"; title: string; detail: string | null; category: string; amount: number; sold_on: string | null;
  due_on: string; paid_on: string | null; phone: string | null; fixed_id: string | null; fixed_month: string | null;
  part: number | null; parts: number | null; receipt_path: string | null;
  /** Nota de um contrato, e o mês do trabalho. */
  contract_id?: string | null; contract_month?: string | null;
  /** Pagamento de um imposto calculado pelo +Ctrl, e o mês das notas. */
  tax?: BizTax | null; tax_month?: string | null;
};
export type BizFixed = {
  id: string; name: string; category: string; amount: number; due_day: number;
  /** Em fim de semana ou feriado, passa para o próximo dia útil. */
  business_day: boolean; subscription: boolean; start_month: string; end_month: string | null;
};
export type BizDraw = { id: string; amount: number; drawn_on: string; note: string | null };
export type BizSwap = { id: string; title: string; amount: number; swapped_on: string; /** Quem pagou a conta do outro. */ payer: "owner" | "business"; category: string; settled_on: string | null };
export type BizSent = { month: string; sent_on: string };
export type BizData = { profile: BizProfile; entries: BizEntry[]; fixed: BizFixed[]; draws: BizDraw[]; swaps: BizSwap[]; sent: BizSent[]; contracts: BizContract[]; saves: BizSave[] };
export type OpenBill = { key: string; title: string; detail: string | null; category: string; amount: number; due_on: string; late: boolean; entry?: BizEntry; fixed?: BizFixed; month?: string; tax?: BizTax };

export const BIZ_CATEGORIES = {
  in: ["Clientes", "Vendas no balcão", "Outros"],
  out: ["Insumos", "Embalagens", "Aluguel", "Luz e internet", "Ferramentas", "Contador", "Frete", "Divulgação", "Impostos", "Outros"],
};

export const cents = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
export const sumOf = <T,>(list: T[], of: (x: T) => number) => cents(list.reduce((t, x) => t + Number(of(x)), 0));
export const dateOf = (iso: string) => new Date(`${iso}T12:00:00`);
export const addDays = (iso: string, n: number) => { const d = dateOf(iso); d.setDate(d.getDate() + n); return isoDay(d); };
export const addMonths = (month: string, n: number) => { const [y, m] = month.split("-").map(Number); return isoDay(new Date(y, m - 1 + n, 1, 12)).slice(0, 7); };
/** Um dia dentro do mês. Dia 31 em mês curto vira o último dia. */
export const dayIn = (month: string, day: number) => {
  const [y, m] = month.split("-").map(Number);
  return isoDay(new Date(y, m - 1, Math.min(day, new Date(y, m, 0).getDate()), 12));
};

export const fixedDue = (f: Pick<BizFixed, "due_day" | "business_day">, month: string) => {
  const d = dateOf(dayIn(month, f.due_day));
  while (f.business_day && (d.getDay() === 0 || d.getDay() === 6 || isHoliday(d))) d.setDate(d.getDate() + 1);
  return isoDay(d);
};

/** Até que dia as contas pesam no valor para retirar: fim do mês, e nunca menos de 7 dias à frente. */
export const billsUntil = (today: string) => {
  const end = dayIn(today.slice(0, 7), 31), week = addDays(today, 7);
  return end > week ? end : week;
};

/** Contas que ainda não foram pagas e vencem até `until`, inclusive as atrasadas. */
export const openBills = (d: BizData, today: string, until = billsUntil(today)): OpenBill[] => {
  const out: OpenBill[] = d.entries.filter((e) => e.kind === "out" && !e.paid_on && e.due_on <= until)
    .map((entry) => ({ key: entry.id, title: entry.title, detail: entry.detail, category: entry.category, amount: Number(entry.amount), due_on: entry.due_on, late: entry.due_on < today, entry }));
  const paid = new Set(d.entries.filter((e) => e.fixed_id && e.fixed_month).map((e) => `${e.fixed_id} ${e.fixed_month}`));
  // Um mês antes: a conta do dia 31 que cai em fim de semana vence só no mês seguinte.
  const first = addMonths(d.profile.start_on.slice(0, 7), -1), last = until.slice(0, 7);
  for (const f of d.fixed) {
    for (let month = f.start_month > first ? f.start_month : first; month <= last && (!f.end_month || month <= f.end_month); month = addMonths(month, 1)) {
      const due_on = fixedDue(f, month), key = `${f.id} ${month}`;
      if (due_on < d.profile.start_on || due_on > until || paid.has(key)) continue;
      out.push({ key, title: f.name, detail: f.subscription ? "Assinatura" : "Conta fixa", category: f.category, amount: Number(f.amount), due_on, late: due_on < today, fixed: f, month });
    }
  }
  out.push(...taxBills(d, today, until));
  return out.sort((a, b) => a.due_on.localeCompare(b.due_on) || a.title.localeCompare(b.title));
};

/** Meses de uma conta fixa que já venceram, hoje inclusive, e ainda não foram pagos. */
export const lateMonths = (d: BizData, fixed: BizFixed, today: string) =>
  openBills({ ...d, fixed: [fixed] }, today, today).filter((b) => b.fixed).map((b) => b.month!);

export const openReceivables = (d: BizData, today: string) => {
  const all = d.entries.filter((e) => e.kind === "in" && !e.paid_on).sort((a, b) => a.due_on.localeCompare(b.due_on));
  const late = all.filter((e) => e.due_on < today);
  return { all, late, total: sumOf(all, (e) => e.amount), lateTotal: sumOf(late, (e) => e.amount) };
};

const signed = (s: BizSwap) => (s.payer === "owner" ? 1 : -1) * Number(s.amount);
/** Contas trocadas ainda sem acerto. Positivo: o negócio deve ao dono. */
export const swapBalance = (swaps: BizSwap[]) => sumOf(swaps.filter((s) => !s.settled_on), signed);

export const cashOf = (d: BizData, today: string) => {
  const counts = (on: string | null) => !!on && on >= d.profile.start_on && on <= today;
  return cents(Number(d.profile.start_balance)
    + sumOf(d.entries.filter((e) => counts(e.paid_on)), (e) => (e.kind === "in" ? 1 : -1) * Number(e.amount))
    - sumOf(d.draws.filter((x) => counts(x.drawn_on)), (x) => x.amount)
    - sumOf(d.swaps.filter((s) => s.payer === "business" && counts(s.swapped_on)), (s) => s.amount)
    - sumOf(d.swaps.filter((s) => counts(s.settled_on)), signed));
};

/** Saldo inicial que faz o caixa de hoje valer `cash`. O histórico continua como está. */
export const rebalance = (d: BizData, today: string, cash: number) => cents(Number(d.profile.start_balance) + cash - cashOf(d, today));

export const withdrawable = (d: BizData, today: string) => {
  const cash = cashOf(d, today), until = billsUntil(today), bills = sumOf(openBills(d, today, until), (b) => b.amount);
  const reserve = Number(d.profile.reserve), owed = Math.max(0, swapBalance(d.swaps));
  const saved = savedIn(d).total, tax = taxAhead(d, today, until), rest = cents(cash - bills - reserve - owed - saved - tax);
  return { cash, bills, until, reserve, owed, saved, tax, free: Math.max(0, rest), missing: rest < 0 ? cents(-rest) : 0 };
};

/** O que foi retirado no mês, para somar à renda do Meu espaço. */
export const drawsIncome = (d: BizData | null, today: string) => {
  if (!d || d.profile.same_income) return null;
  const total = sumOf(d.draws.filter((x) => x.drawn_on.slice(0, 7) === today.slice(0, 7)), (x) => x.amount);
  return total ? { total, received: total, pending: 0 as const } : null;
};

/** Divide um valor em parcelas mensais. A última leva a diferença de centavos. */
export const splitParts = (e: Omit<BizEntry, "id">, parts: number): Omit<BizEntry, "id">[] => {
  if (parts <= 1) return [{ ...e, part: null, parts: null }];
  const each = Math.floor((Number(e.amount) * 100) / parts) / 100, day = Number(e.due_on.slice(8));
  return Array.from({ length: parts }, (_, i) => ({
    ...e, amount: i === parts - 1 ? cents(Number(e.amount) - each * (parts - 1)) : each,
    due_on: dayIn(addMonths(e.due_on.slice(0, 7), i), day), paid_on: i ? null : e.paid_on, part: i + 1, parts,
  }));
};
/** O banco recusou porque a conta fixa daquele mês já foi paga em outro toque ou aparelho. */
export const alreadyPaid = (error: unknown) => (error as { code?: string } | null)?.code === "23505";
