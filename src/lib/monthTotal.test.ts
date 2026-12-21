import { describe, expect, it } from "vitest";
import { monthCharges, monthTotal, type MonthSources } from "./monthTotal";

const NONE: MonthSources = { subscriptions: [], payments: [], bills: [], installments: [], purchases: [], financings: [], loans: [], debts: [], fixed: [], fixedMonths: [] };
const DEZ = "2026-12-01";
const today = new Date(2026, 11, 21, 15);
const sub = (p = {}) => ({ id: "s", name: "Netflix", value: 50, frequency: "monthly", renewal_date: "2026-12-10", ...p });
const bill = (p = {}) => ({ id: "b", card_id: "c", card_name: "Nubank", reference_month: DEZ, amount: 500, due_date: "2026-12-28", is_paid: false, ...p });
const inst = (p = {}) => ({ id: "i", card_id: null, card_name: null, name: "Geladeira", installment_value: 100, total_installments: 12, current_installment: 3, due_day: 5, start_date: "2026-11-05", is_active: true, ...p });
const buy = (p = {}) => ({ id: "p", store: "Mercado Livre", item: "Fone", amount: 129.9, purchased_on: "2026-12-21", kind: "purchase" as const, billing_cycle: null, category: "Compras", url: null, source: "manual" as const, ...p });
const sum = (s: Partial<MonthSources>, month = DEZ) => monthTotal(monthCharges({ ...NONE, ...s }, month), today);

describe("total do mês", () => {
  it("soma o que já saiu e o que ainda vence", () => {
    const r = sum({ subscriptions: [sub(), sub({ id: "s2", name: "Spotify", value: 12.45, renewal_date: "2026-12-25" })], purchases: [buy()] });
    expect(r).toEqual({ total: 192.35, left: 12.45, gone: 179.9, upcoming: 1 });
  });
  it("conta a assinatura mensal que já renovou para o mês que vem", () => {
    expect(sum({ subscriptions: [sub({ renewal_date: "2027-01-10" })] }).total).toBe(50);
  });
  it("assinatura anual só entra no mês dela, com o valor cheio", () => {
    expect(sum({ subscriptions: [sub({ frequency: "annual", value: 240 })] }).total).toBe(240);
    expect(sum({ subscriptions: [sub({ frequency: "annual", value: 240, renewal_date: "2027-03-10" })] }).total).toBe(0);
  });
  it("teste grátis não é cobrança", () => {
    expect(sum({ subscriptions: [sub({ trial_end_date: "2026-12-30T00:00:00Z" })] }).total).toBe(0);
  });
  it("não soma de novo o que está dentro da fatura lançada", () => {
    expect(sum({ bills: [bill()], subscriptions: [sub({ card_id: "c" })], installments: [inst({ card_id: "c" })] }).total).toBe(500);
    expect(sum({ subscriptions: [sub({ card_id: "c" })], installments: [inst({ card_id: "c" })] }).total).toBe(150);
  });
  it("fatura paga conta no total, mas não no que falta", () => {
    expect(sum({ bills: [bill({ is_paid: true })] })).toEqual({ total: 500, left: 0, gone: 500, upcoming: 0 });
  });
  it("parcela só conta dentro do prazo", () => {
    expect(sum({ installments: [inst()] }).total).toBe(100);
    expect(sum({ installments: [inst()] }, "2027-11-01").total).toBe(0);
  });
  it("compra de assinatura já cadastrada não repete", () => {
    expect(sum({ subscriptions: [sub()], purchases: [buy({ store: "NETFLIX", kind: "subscription", amount: 50 })] }).total).toBe(50);
  });
  it("dívida, empréstimo e financiamento entram", () => {
    const term = { id: "x", name: "X", installment_value: 10, due_day: 30, start_date: "2026-12-30" };
    const r = sum({
      loans: [{ ...term, total_installments: 2, paid_installments: 0 }], financings: [{ ...term, term_months: 2, current_installment: 1 }],
      debts: [{ id: "d", debt_name: "Ana", person_name: "Ana", is_installment: false, installment_value: null, total_value: 30, payment_date: "2026-12-05", is_paid: true, paid_at: "2026-12-06T10:00:00Z" }],
    });
    expect(r).toEqual({ total: 50, left: 20, gone: 30, upcoming: 2 });
  });
  it("dia 31 cai no último dia do mês curto", () => {
    expect(monthCharges({ ...NONE, subscriptions: [sub({ renewal_date: "2026-12-31" })] }, "2027-02-01")[0].dueDate.getDate()).toBe(28);
  });
});
