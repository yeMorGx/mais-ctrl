/** Tudo que a pessoa gasta em um mês: o que já saiu e o que ainda vence. Contas puras, sem banco. */
import { numberIn, paidCount, subscriptionIn, type BillRow, type InstallmentRow, type PaymentRow, type SubscriptionRow } from "./cardMonth";
import { fixedIn, type FixedMonthRow, type FixedRow } from "./fixedExpenses";
import type { Purchase } from "./purchases";

export type ChargeKind = "fixed" | "subscription" | "card" | "installment" | "purchase" | "financing" | "loan" | "debt";
export type MonthCharge = { id: string; name: string; kind: ChargeKind; value: number; dueDate: Date; paid: boolean; website?: string | null };

/** Linha de useAllSubscriptions (assinaturas próprias e a parte da pessoa nas divididas). */
export type MonthSubscription = Pick<SubscriptionRow, "id" | "name" | "value" | "frequency" | "renewal_date">
  & Partial<Pick<SubscriptionRow, "card_id" | "next_value" | "website">> & { trial_end_date?: string | null };
type Term = { id: string; name: string; installment_value: number; due_day: number; start_date: string };
export type MonthSources = {
  subscriptions: MonthSubscription[]; payments: PaymentRow[]; bills: BillRow[]; installments: InstallmentRow[]; purchases: Purchase[];
  fixed: FixedRow[]; fixedMonths: FixedMonthRow[];
  financings: (Term & { term_months: number; current_installment: number })[];
  loans: (Term & { total_installments: number; paid_installments: number })[];
  /** Só o que a pessoa deve (type = i_owe). */
  debts: { id: string; debt_name: string | null; person_name: string; is_installment: boolean; installment_value: number | null; total_value: number; payment_date: string | null; is_paid: boolean; paid_at: string | null }[];
};

const plain = (s: string) => s.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const cents = (n: number) => Math.round(n * 100) / 100;

/** `month` no formato "aaaa-mm-01". */
export const monthCharges = (src: MonthSources, month: string): MonthCharge[] => {
  const ym = month.slice(0, 7);
  const [year, m] = [Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1];
  const last = new Date(year, m + 1, 0).getDate();
  const at = (day: number) => new Date(year, m, Math.min(Math.max(day || 1, 1), last));
  const dayOf = (iso: string) => Number(iso.slice(8, 10));
  const list: MonthCharge[] = [];

  for (const b of src.bills) {
    if (b.reference_month.slice(0, 7) !== ym) continue;
    const due = b.due_date?.slice(0, 7) === ym ? at(dayOf(b.due_date)) : at(last);
    list.push({ id: `c-${b.id}`, name: b.card_name, kind: "card", value: Number(b.amount) || 0, dueDate: due, paid: b.is_paid });
  }
  // O que é cobrado em um cartão com a fatura do mês lançada já está no valor dela.
  const billed = new Set(src.bills.filter((b) => b.card_id && b.reference_month.slice(0, 7) === ym).map((b) => b.card_id));
  const inBill = (cardId?: string | null) => !!cardId && billed.has(cardId);

  for (const f of src.fixed) {
    const now = inBill(f.card_id) ? null : fixedIn(f, src.fixedMonths, month);
    if (now) list.push({ id: `g-${f.id}`, name: f.name, kind: "fixed", value: now.amount, dueDate: at(f.due_day), paid: now.paid });
  }
  for (const s of src.subscriptions) {
    if (!s.renewal_date || inBill(s.card_id)) continue;
    const value = subscriptionIn({ website: null, card_id: null, next_value: null, ...s, created_at: null }, month);
    if (value == null) continue;
    const dueDate = at(dayOf(s.renewal_date));
    // Em teste grátis nada é cobrado até o teste acabar.
    if (s.trial_end_date && new Date(s.trial_end_date) > dueDate) continue;
    list.push({ id: `s-${s.id}`, name: s.name, website: s.website, kind: "subscription", value, dueDate, paid: src.payments.some((p) => p.subscription_id === s.id && p.month.slice(0, 7) === ym) });
  }
  for (const i of src.installments) {
    const n = numberIn(i, month);
    if (n < 1 || n > i.total_installments || inBill(i.card_id)) continue;
    list.push({ id: `i-${i.id}`, name: i.name, kind: "installment", value: Number(i.installment_value) || 0, dueDate: at(i.due_day), paid: n <= paidCount(i) });
  }
  for (const f of src.financings) {
    const n = numberIn(f, month);
    if (n < 1 || n > f.term_months) continue;
    list.push({ id: `f-${f.id}`, name: f.name, kind: "financing", value: Number(f.installment_value) || 0, dueDate: at(f.due_day), paid: n < f.current_installment });
  }
  for (const l of src.loans) {
    const n = numberIn(l, month);
    if (n < 1 || n > l.total_installments) continue;
    list.push({ id: `l-${l.id}`, name: l.name, kind: "loan", value: Number(l.installment_value) || 0, dueDate: at(l.due_day), paid: n <= l.paid_installments });
  }
  for (const d of src.debts) {
    const when = d.is_paid ? d.paid_at ?? d.payment_date : d.payment_date;
    if (when?.slice(0, 7) !== ym) continue;
    list.push({ id: `d-${d.id}`, name: d.debt_name || d.person_name, kind: "debt", value: Number(d.is_installment && d.installment_value ? d.installment_value : d.total_value) || 0, dueDate: at(dayOf(when)), paid: d.is_paid });
  }
  // Compra registrada como assinatura não soma de novo se a assinatura já está cadastrada.
  const names = new Set(src.subscriptions.map((s) => plain(s.name)));
  for (const p of src.purchases) {
    if (p.purchased_on.slice(0, 7) !== ym || (p.kind === "subscription" && names.has(plain(p.store)))) continue;
    list.push({ id: `p-${p.id}`, name: p.store, kind: "purchase", value: p.amount, dueDate: at(dayOf(p.purchased_on)), paid: true });
  }
  return list.sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());
};

export const monthTotal = (charges: MonthCharge[], today: Date) => {
  const sum = (l: MonthCharge[]) => cents(l.reduce((s, c) => s + c.value, 0));
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const upcoming = charges.filter((c) => !c.paid && c.dueDate >= start);
  const total = sum(charges);
  const left = sum(upcoming);
  return { total, left, gone: cents(total - left), upcoming: upcoming.length };
};
