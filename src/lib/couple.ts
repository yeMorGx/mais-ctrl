/** Contas do Couple: o mês, a divisão e quem passa quanto para quem. Sem banco nem tela. Meses são "aaaa-mm-01". */
export type SplitMode = "equal" | "income" | "custom";
export type CoupleBill = {
  id: string; name: string; category: string; amount: number; due_day: number; varies: boolean; start_month: string; end_month: string | null; every_months: number;
  payer: string | null; split: SplitMode | null; owner_pct: number | null; source_id: string | null; website: string | null; created_by: string;
};
export type CoupleBillMonth = { id: string; bill_id: string; month: string; amount: number | null; paid_at: string | null; paid_by: string | null };
export type CoupleIncome = { id: string; member_id: string; name: string; amount: number; recurrence: string; received_on: string | null; created_at?: string };
export type Settlement = { id: string; month: string; from_user: string; to_user: string; amount: number; created_at?: string };
export type CoupleSplit = { mode: SplitMode; owner_pct: number };
export type CoupleMoney = { bills: CoupleBill[]; months: CoupleBillMonth[]; incomes: CoupleIncome[]; settlements: Settlement[]; split: CoupleSplit };
/** owner = quem criou o espaço. */
export type Pair = { owner: string; partner: string };

export const COUPLE_CATEGORIES = ["Moradia", "Contas da casa", "Mercado", "Restaurante", "Transporte", "Saúde", "Assinaturas", "Lazer", "Filhos e pets", "Outros"];
export const SPLIT_LABEL: Record<SplitMode, string> = { equal: "Meio a meio", income: "Pela renda", custom: "Outra divisão" };

const cents = (n: number) => Math.round(n * 100) / 100;
const ym = (iso: string) => iso.slice(0, 7);
const index = (iso: string) => Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7)) - 1;

/** Valor e situação da conta no mês, ou null se ela não cai nele. */
export const billIn = (b: CoupleBill, months: CoupleBillMonth[], month: string) => {
  const gap = index(month) - index(b.start_month);
  if (gap < 0 || gap % (b.every_months || 1) !== 0 || (b.end_month && index(month) > index(b.end_month))) return null;
  const entry = months.find((m) => m.bill_id === b.id && ym(m.month) === ym(month));
  return { amount: Number(entry?.amount ?? b.amount), paid: !!entry?.paid_at, paidBy: entry?.paid_at ? entry.paid_by : null, entry };
};
export const isOnce = (b: Pick<CoupleBill, "start_month" | "end_month">) => !!b.end_month && ym(b.end_month) === ym(b.start_month);

/** Renda de cada um no mês. Semanal conta 4 vezes, anual em 12 partes e a única só no mês em que entrou. */
export const incomeIn = (i: CoupleIncome, month: string) => {
  if (i.recurrence === "one_time") return ym(i.received_on ?? i.created_at ?? "") === ym(month) ? Number(i.amount) : 0;
  return Number(i.amount) * ({ weekly: 4, yearly: 1 / 12 }[i.recurrence] ?? 1);
};

/** Parte de quem criou o espaço (0 a 1). Sem renda cadastrada, "pela renda" vira meio a meio. */
export const ownerShare = (b: Pick<CoupleBill, "split" | "owner_pct"> | null, split: CoupleSplit, income: { owner: number; partner: number }) => {
  const mode = b?.split ?? split.mode;
  if (mode === "custom") return Number(b?.split ? b.owner_pct : split.owner_pct) / 100;
  const total = income.owner + income.partner;
  return mode === "income" && total > 0 ? income.owner / total : 0.5;
};

export type CoupleItem = { bill: CoupleBill; amount: number; paid: boolean; paidBy: string | null; due: string; owner: number };
export type CoupleMonth = {
  items: CoupleItem[]; income: { owner: number; partner: number; total: number };
  total: number; paid: number; left: number; rest: number;
  /** Só entra no acerto o que já foi pago e tem dono do pagamento. */
  settle: { paidOwner: number; paidPartner: number; partOwner: number; partPartner: number; due: number; done: number; from: string; to: string; amount: number };
};

export const coupleMonth = (d: CoupleMoney, pair: Pair, month: string): CoupleMonth => {
  const [y, m] = [Number(month.slice(0, 4)), Number(month.slice(5, 7))];
  const last = new Date(y, m, 0).getDate();
  const of = (id: string) => cents(d.incomes.filter((i) => i.member_id === id).reduce((s, i) => s + incomeIn(i, month), 0));
  const income = { owner: of(pair.owner), partner: of(pair.partner), total: 0 };
  income.total = cents(income.owner + income.partner);

  const items = d.bills.flatMap((bill): CoupleItem[] => {
    const now = billIn(bill, d.months, month);
    if (!now) return [];
    return [{ bill, amount: now.amount, paid: now.paid, paidBy: now.paidBy, due: `${ym(month)}-${String(Math.min(bill.due_day, last)).padStart(2, "0")}`, owner: ownerShare(bill, d.split, income) }];
  }).sort((a, b) => a.due.localeCompare(b.due) || a.bill.name.localeCompare(b.bill.name));

  const sum = (l: CoupleItem[]) => cents(l.reduce((s, i) => s + i.amount, 0));
  const total = sum(items), paid = sum(items.filter((i) => i.paid));
  const counted = items.filter((i) => i.paid && (i.paidBy === pair.owner || i.paidBy === pair.partner));
  const paidOwner = sum(counted.filter((i) => i.paidBy === pair.owner));
  const paidPartner = sum(counted.filter((i) => i.paidBy === pair.partner));
  const partOwner = cents(counted.reduce((s, i) => s + i.amount * i.owner, 0));
  const partPartner = cents(paidOwner + paidPartner - partOwner);
  // Positivo: quem criou pagou a mais, então recebe.
  const due = cents(paidOwner - partOwner);
  const done = cents(d.settlements.filter((s) => ym(s.month) === ym(month)).reduce((s, x) => s + (x.to_user === pair.owner ? Number(x.amount) : -Number(x.amount)), 0));
  const open = cents(due - done);
  return {
    items, income, total, paid, left: cents(total - paid), rest: cents(income.total - total),
    settle: { paidOwner, paidPartner, partOwner, partPartner, due, done, amount: Math.abs(open), from: open >= 0 ? pair.partner : pair.owner, to: open >= 0 ? pair.owner : pair.partner },
  };
};

export type Dream = { id: string; name: string; target_amount: number; current_amount: number; deadline: string | null; image_url: string | null; created_by?: string };
export type Contribution = { id: string; dream_id: string; member_id: string; amount: number; contributed_on: string };
/** Guardado, por pessoa, e quanto falta por mês até o prazo (contando o mês atual). */
export const dreamProgress = (d: Dream, list: Contribution[], pair: Pair, today: string) => {
  const mine = list.filter((c) => c.dream_id === d.id);
  const by = (id: string) => cents(mine.filter((c) => c.member_id === id).reduce((s, c) => s + Number(c.amount), 0));
  const saved = cents(mine.reduce((s, c) => s + Number(c.amount), 0));
  const missing = Math.max(0, cents(Number(d.target_amount) - saved));
  const months = d.deadline ? index(d.deadline) - index(today) + 1 : null;
  return { saved, missing, owner: by(pair.owner), partner: by(pair.partner), done: missing === 0 && saved > 0, late: months != null && months < 1 && missing > 0, perMonth: months != null && months >= 1 && missing > 0 ? cents(missing / months) : null };
};

/** "3 anos e 2 meses". Só quando o casal informou uma data anterior à criação do espaço; a data padrão não diz nada. */
export const togetherFor = (started: string | null, created: string, now: Date): string | null => {
  if (!started || started.slice(0, 10) >= created.slice(0, 10)) return null;
  const [y, m, d] = started.slice(0, 10).split("-").map(Number);
  const months = (now.getFullYear() - y) * 12 + now.getMonth() + 1 - m - (now.getDate() < d ? 1 : 0);
  if (months < 1) return null;
  const [years, rest] = [Math.floor(months / 12), months % 12];
  return [years ? `${years} ${years === 1 ? "ano" : "anos"}` : "", rest ? `${rest} ${rest === 1 ? "mês" : "meses"}` : ""].filter(Boolean).join(" e ");
};

/** Dias juntos e quanto falta para o próximo aniversário de namoro. Mesma regra do "juntos há": só com data informada. */
export const coupleTime = (started: string | null, created: string, now: Date) => {
  if (!started || started.slice(0, 10) >= created.slice(0, 10)) return null;
  const [y, m, d] = started.slice(0, 10).split("-").map(Number);
  const day = (a: Date) => Date.UTC(a.getFullYear(), a.getMonth(), a.getDate()) / 864e5;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = day(today) - day(new Date(y, m - 1, d));
  if (days < 1) return null;
  let years = today.getFullYear() - y;
  let next = new Date(today.getFullYear(), m - 1, d);
  if (next < today) { next = new Date(today.getFullYear() + 1, m - 1, d); years += 1; }
  return { days, years, until: day(next) - day(today) };
};
