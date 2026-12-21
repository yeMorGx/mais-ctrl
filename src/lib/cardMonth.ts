/** O que cai em um cartão em um mês, e quanto disso já foi pago. Contas puras, sem banco. */
import { fixedIn, type FixedMonthRow, type FixedRow } from "./fixedExpenses";

export type BillRow = { id: string; card_id: string | null; card_name: string; reference_month: string; amount: number; due_date: string | null; is_paid: boolean };
export type InstallmentRow = {
  id: string; card_id: string | null; card_name: string | null; name: string; installment_value: number;
  total_installments: number; current_installment: number; due_day: number; start_date: string; is_active: boolean;
};
export type SubscriptionRow = {
  id: string; card_id: string | null; name: string; website: string | null; value: number; next_value: number | null;
  frequency: string; renewal_date: string; created_at: string | null;
};
export type PaymentRow = { id: string; subscription_id: string; month: string };
export type CardActivity = {
  bills: BillRow[]; installments: InstallmentRow[]; subscriptions: SubscriptionRow[]; payments: PaymentRow[]; fixed: FixedRow[]; fixedMonths: FixedMonthRow[];
};
export const EMPTY_ACTIVITY: CardActivity = { bills: [], installments: [], subscriptions: [], payments: [], fixed: [], fixedMonths: [] };

/** Meses são sempre "yyyy-mm-01". */
const index = (iso: string) => Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7)) - 1;
const fromIndex = (i: number) => `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}-01`;
export const monthOf = (d: Date) => fromIndex(d.getFullYear() * 12 + d.getMonth());
export const shiftMonth = (month: string, by: number) => fromIndex(index(month) + by);

/** Quantas parcelas já foram pagas. No banco, current_installment é a próxima a pagar. */
export const paidCount = (i: Pick<InstallmentRow, "is_active" | "current_installment" | "total_installments">) =>
  (i.is_active ? Math.min(i.current_installment - 1, i.total_installments) : i.total_installments);
/** Campos do banco para "paguei N parcelas". Pagar todas encerra a compra. */
export const withPaid = (total: number, paid: number) => {
  const n = Math.max(0, Math.min(total, paid));
  return { current_installment: Math.min(n + 1, total), is_active: n < total };
};
/** Número da parcela que cai no mês (pode sair de 1..total, quando não há parcela nele). */
export const numberIn = (i: Pick<InstallmentRow, "start_date">, month: string) => index(month) - index(i.start_date) + 1;

/** Valor da assinatura no mês, ou null se ela não cobra nele. */
export const subscriptionIn = (s: SubscriptionRow, month: string): number | null => {
  if (s.created_at && index(month) < index(s.created_at)) return null;
  const gap = index(month) - index(s.renewal_date);
  const every = { annual: 12, yearly: 12, semiannual: 6, quarterly: 3 }[s.frequency] ?? 1;
  if (gap % every !== 0) return null;
  // O valor novo vale a partir da próxima cobrança.
  const value = gap >= 0 && s.next_value != null ? s.next_value : s.value;
  return Number(value) * ({ weekly: 4, daily: 30 }[s.frequency] ?? 1);
};

export type MonthItem = { key: string; kind: "installment" | "subscription" | "fixed"; name: string; amount: number; paid: boolean; website?: string | null } & (
  | { kind: "installment"; row: InstallmentRow; number: number }
  | { kind: "subscription"; row: SubscriptionRow }
  | { kind: "fixed"; row: FixedRow }
);
export type CardMonth = {
  bill: BillRow | null; items: MonthItem[];
  /** Soma de parcelas e assinaturas do mês. */
  known: number;
  /** A fatura, se foi lançada; senão, a soma dos itens. A fatura já inclui os itens, então nunca se somam os dois. */
  total: number;
  paid: number; left: number;
  /** Parte da fatura que não é parcela nem assinatura conhecida. */
  other: number;
};
const cents = (n: number) => Math.round(n * 100) / 100;

export const cardMonth = (cardId: string, data: CardActivity, month: string): CardMonth => {
  const bill = data.bills.find((b) => b.card_id === cardId && b.reference_month.slice(0, 7) === month.slice(0, 7)) ?? null;
  const items: MonthItem[] = [];
  for (const row of data.installments) {
    if (row.card_id !== cardId) continue;
    const number = numberIn(row, month);
    if (number < 1 || number > row.total_installments) continue;
    items.push({ key: `i-${row.id}`, kind: "installment", row, number, name: row.name, amount: Number(row.installment_value), paid: number <= paidCount(row) });
  }
  for (const row of data.subscriptions) {
    if (row.card_id !== cardId) continue;
    const amount = subscriptionIn(row, month);
    if (amount == null) continue;
    const paid = data.payments.some((p) => p.subscription_id === row.id && p.month.slice(0, 7) === month.slice(0, 7));
    items.push({ key: `s-${row.id}`, kind: "subscription", row, name: row.name, amount, paid, website: row.website });
  }
  for (const row of data.fixed) {
    const now = row.card_id === cardId ? fixedIn(row, data.fixedMonths, month) : null;
    if (now) items.push({ key: `g-${row.id}`, kind: "fixed", row, name: row.name, amount: now.amount, paid: now.paid });
  }
  const known = cents(items.reduce((s, i) => s + i.amount, 0));
  const total = bill ? Number(bill.amount) : known;
  const paidItems = cents(items.filter((i) => i.paid).reduce((s, i) => s + i.amount, 0));
  const paid = bill?.is_paid ? total : Math.min(total, paidItems);
  return { bill, items, known, total, paid, left: cents(total - paid), other: bill ? Math.max(0, cents(total - known)) : 0 };
};

/** O que a pilha da Visão geral mostra: a fatura em aberto que vence primeiro ou, sem fatura, o mês atual. */
export type CardSummary = { month: string; amount: number; dueDate: string | null; fromBill: boolean; moreOpen: number; allPaid: boolean };
export const cardSummary = (cardId: string, data: CardActivity, today: Date): CardSummary => {
  const open = data.bills.filter((b) => b.card_id === cardId && !b.is_paid)
    .sort((a, b) => (a.due_date ?? a.reference_month).localeCompare(b.due_date ?? b.reference_month));
  const month = open[0]?.reference_month ?? monthOf(today);
  const m = cardMonth(cardId, data, month);
  return { month, amount: m.left, dueDate: open[0]?.due_date ?? null, fromBill: !!open[0], moreOpen: Math.max(0, open.length - 1), allPaid: m.total > 0 && m.left === 0 };
};
