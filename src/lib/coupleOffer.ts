/** Conta que acabou de entrar no Meu espaço, já no formato do Couple. Meses são "aaaa-mm-01". */
import { monthOf, paidCount, shiftMonth, type InstallmentRow } from "./cardMonth";
import type { Investment } from "./investments";

export type OfferItem = {
  /** Id no Meu espaço: evita trazer a mesma conta duas vezes. */
  id: string;
  name: string; category: string; amount: number; due_day: number; varies: boolean;
  start_month: string; end_month: string | null; every_months: number; website: string | null;
  /** Já foi paga no primeiro mês. */
  paid: boolean;
};
type Base = Pick<OfferItem, "id" | "name" | "amount" | "due_day" | "start_month"> & Partial<OfferItem>;

const first = (iso: string) => `${iso.slice(0, 7)}-01`;
const dayOf = (iso: string) => Number(iso.slice(8, 10));
const later = (a: string, b: string) => (a > b ? a : b);
/** Null quando não há o que dividir: sem nome, sem valor ou sem dia. */
const item = (b: Base): OfferItem | null => {
  const amount = Math.round(b.amount * 100) / 100, name = b.name.trim().slice(0, 60);
  if (!name || !(amount > 0) || !(b.due_day >= 1 && b.due_day <= 31)) return null;
  return { varies: false, end_month: null, every_months: 1, website: null, paid: false, ...b, name, amount, category: b.category?.trim().slice(0, 40) || "Outros" };
};

const EVERY: Record<string, number> = { annual: 12, yearly: 12, semiannual: 6, quarterly: 3 };
export const fromSubscription = (s: { id: string; name: string; value: number; frequency?: string; renewal_date: string; website?: string | null }, month = monthOf(new Date())) => {
  const every = EVERY[s.frequency ?? ""] ?? 1, renewal = first(s.renewal_date);
  return item({
    id: s.id, name: s.name, amount: Number(s.value) * ({ weekly: 4, daily: 30 }[s.frequency ?? ""] ?? 1), due_day: dayOf(s.renewal_date), category: "Assinaturas", website: s.website ?? null,
    every_months: every, start_month: every > 1 ? renewal : later(renewal, month),
  });
};
/** Sem vencimento, cai no fim do mês da fatura. */
export const fromCardBill = (b: { id: string; card_name: string; amount: number; due_date: string | null; reference_month: string; is_paid: boolean }) => {
  const month = first(b.due_date ?? b.reference_month);
  return item({ id: b.id, name: `Fatura ${b.card_name.trim()}`, amount: Number(b.amount), due_day: b.due_date ? dayOf(b.due_date) : 31, start_month: month, end_month: month, paid: b.is_paid });
};
export const fromFixed = (f: { id: string; name: string; category: string; amount: number; due_day: number; varies: boolean }, month = monthOf(new Date())) => item({ id: f.id, name: f.name, category: f.category, amount: Number(f.amount), due_day: f.due_day, varies: f.varies, start_month: month });
/** Parcelas que faltam, a partir da próxima. Serve para compra parcelada, empréstimo e financiamento. */
export const fromInstallments = (i: { id: string; name: string; amount: number; due_day: number; start_date: string; total: number; paid: number; category?: string | null }, month = monthOf(new Date())) => {
  const left = i.total - i.paid;
  if (left < 1) return null;
  const start = later(shiftMonth(first(i.start_date), i.paid), month);
  return item({ id: i.id, name: i.name, amount: i.amount, due_day: i.due_day, category: i.category ?? undefined, start_month: start, end_month: shiftMonth(start, left - 1) });
};
/** Compra parcelada como está no banco. */
export const fromInstallmentRow = (i: Omit<InstallmentRow, "card_id" | "card_name"> & { category?: string | null }) => fromInstallments({ id: i.id, name: i.name, amount: Number(i.installment_value), due_day: i.due_day, start_date: i.start_date, total: i.total_installments, paid: paidCount(i), category: i.category });
export const fromLoan = (l: { id: string; name: string; installment_value: number; due_day: number; start_date: string; total_installments: number; paid_installments: number; status: string }) => (
  l.status === "active" ? fromInstallments({ id: l.id, name: l.name, amount: Number(l.installment_value), due_day: l.due_day, start_date: l.start_date, total: l.total_installments, paid: l.paid_installments }) : null);
type FinancingRow = { name: string; asset_type: string; installment_value: number; due_day: number; start_date: string; term_months: number; current_installment: number; status: string };
export const fromFinancing = (f: FinancingRow & { id: string }) => (
  f.status === "active" ? fromInstallments({ id: f.id, name: f.name, amount: Number(f.installment_value), due_day: f.due_day, start_date: f.start_date, total: f.term_months, paid: f.current_installment - 1, category: f.asset_type === "home" ? "Moradia" : f.asset_type === "vehicle" ? "Transporte" : null }) : null);
/** Compra feita na internet já está paga. Vale só no mês dela, mesmo a de assinatura: quem repete é a assinatura cadastrada. */
export const fromPurchase = (p: { id: string; item: string; amount: number; purchased_on: string; category: string }) => {
  const month = first(p.purchased_on);
  return item({ id: p.id, name: p.item, amount: Number(p.amount), due_day: dayOf(p.purchased_on), category: p.category, start_month: month, end_month: month, paid: true });
};

/** Dívida de quem está usando. O que os outros devem não vai para o casal. */
export const fromDebt = (d: { id: string; type: string; debt_name: string | null; person_name: string; is_paid: boolean; is_installment: boolean; installment_value: number | null; total_installments: number | null; current_installment: number | null; total_value: number; payment_date: string | null }, month = monthOf(new Date())) => {
  if (d.type !== "i_owe" || d.is_paid || !d.payment_date) return null;
  const parts = d.is_installment && Number(d.installment_value) > 0 && d.total_installments ? d.total_installments - Math.max(0, (d.current_installment ?? 1) - 1) : 1;
  if (parts < 1) return null;
  const start = later(first(d.payment_date), month), amount = Number(d.is_installment && d.installment_value ? d.installment_value : d.total_value);
  return item({ id: d.id, name: d.debt_name || d.person_name, amount, due_day: dayOf(d.payment_date), start_month: start, end_month: shiftMonth(start, parts - 1) });
};

export type InvestItem = Pick<Investment, "name" | "type" | "institution" | "ticker" | "quantity" | "avg_price" | "invested_amount" | "current_amount" | "rate_mode" | "rate_value" | "start_date" | "maturity_date">;
export type EventItem = { title: string; starts_on: string; note: string | null };
/** Cada coisa vai para a sua tela do Couple. */
export type CoupleOffer = { to: "bills"; items: OfferItem[] } | { to: "wealth"; item: InvestItem } | { to: "calendar"; item: EventItem };

/** `value`: quanto vale hoje. Ativo já vendido fica de fora. */
export const fromInvestment = (i: InvestItem, value = Number(i.current_amount)): CoupleOffer | null => (value > 0 ? {
  to: "wealth", item: {
    name: i.name, type: i.type, institution: i.institution, ticker: i.ticker, quantity: i.quantity, avg_price: i.avg_price, invested_amount: i.invested_amount,
    current_amount: Math.round(value * 100) / 100, rate_mode: i.rate_mode, rate_value: i.rate_value, start_date: i.start_date, maturity_date: i.maturity_date,
  },
} : null);
export const fromTask = (t: { title: string; description: string | null; due_date: string | null; completed: boolean }): CoupleOffer | null => (
  t.due_date && !t.completed && t.title.trim() ? { to: "calendar", item: { title: t.title.trim().slice(0, 80), starts_on: t.due_date.slice(0, 10), note: t.description?.trim().slice(0, 300) || null } } : null);

type Show = (offer: CoupleOffer, now: boolean) => void;
let show: Show | null = null;
export const onCoupleOffer = (fn: Show) => { show = fn; return () => { if (show === fn) show = null; }; };
/** Pergunta se a conta também vai para o Couple. Sem Couple ativo, nada aparece. */
export const offerToCouple = (...items: (OfferItem | null)[]) => { const list = items.filter((i): i is OfferItem => !!i); if (list.length) show?.({ to: "bills", items: list }, false); };
export const askCouple = (offer: CoupleOffer | null) => { if (offer) show?.(offer, false); };
/** A pessoa já escolheu no botão direito: coloca direto e mostra onde ficou. */
export const addToCouple = (offer: CoupleOffer) => show?.(offer, true);

/** Marca a linha da lista: o botão direito nela ganha "Adicionar no Couple". */
export const coupleCtx = (offer: OfferItem | CoupleOffer | null): { "data-couple"?: string } => (offer ? { "data-couple": JSON.stringify("to" in offer ? offer : { to: "bills", items: [offer] }) } : {});
export const readCtx = (el: Element | null): CoupleOffer | null => {
  const raw = el?.closest("[data-couple]")?.getAttribute("data-couple");
  return raw ? JSON.parse(raw) as CoupleOffer : null;
};
