import { describe, expect, it, vi } from "vitest";
import { billIn, type CoupleBill } from "./couple";
import { fromCardBill, fromFixed, fromInstallments, fromDebt, fromInvestment, fromPurchase, fromSubscription, fromTask, coupleCtx, readCtx, offerToCouple, onCoupleOffer, type OfferItem } from "./coupleOffer";

const DEZ = "2026-12-01";
const falls = (o: OfferItem | null, month: string) => !!billIn({ ...o!, payer: null, split: null, owner_pct: null, source_id: o!.id, created_by: "a" } as CoupleBill, [], month);

describe("conta do Meu espaço no formato do Couple", () => {
  const sub = { id: "s", name: "Netflix", value: 55.9, frequency: "monthly", renewal_date: "2027-01-10", website: "netflix.com" };
  it("assinatura mensal começa na próxima cobrança, nunca no passado", () => {
    expect(fromSubscription(sub, DEZ)).toMatchObject({ start_month: "2027-01-01", due_day: 10, every_months: 1, category: "Assinaturas", paid: false });
    expect(fromSubscription({ ...sub, renewal_date: "2026-03-10" }, DEZ)).toMatchObject({ start_month: DEZ });
  });
  it("assinatura anual cai só no mês dela, e a semanal conta 4 vezes", () => {
    const year = fromSubscription({ ...sub, frequency: "annual", renewal_date: "2026-03-10" }, DEZ);
    expect([falls(year, "2027-03-01"), falls(year, DEZ)]).toEqual([true, false]);
    expect(fromSubscription({ ...sub, frequency: "weekly", value: 10 }, DEZ)?.amount).toBe(40);
  });
  it("fatura vale só no mês do vencimento", () => {
    const bill = fromCardBill({ id: "b", card_name: "Nubank", amount: 900, due_date: "2027-01-05", reference_month: DEZ, is_paid: true });
    expect(bill).toMatchObject({ name: "Fatura Nubank", start_month: "2027-01-01", end_month: "2027-01-01", due_day: 5, paid: true });
    expect(fromCardBill({ id: "b", card_name: "Nubank", amount: 900, due_date: null, reference_month: DEZ, is_paid: false })).toMatchObject({ start_month: DEZ, due_day: 31 });
  });
  it("parcelas entram a partir da que falta e acabam na última", () => {
    const base = { id: "i", name: "Geladeira", amount: 300, due_day: 8, start_date: "2026-10-08", total: 10, paid: 2 };
    expect(fromInstallments(base, DEZ)).toMatchObject({ start_month: DEZ, end_month: "2027-07-01" });
    expect(fromInstallments({ ...base, paid: 0 }, DEZ)).toMatchObject({ start_month: DEZ, end_month: "2027-09-01" });
    expect(fromInstallments({ ...base, paid: 10 }, DEZ)).toBeNull();
  });
  it("compra já entra paga, e gasto fixo segue sem fim", () => {
    expect(fromPurchase({ id: "p", item: "Livro", amount: 54.9, purchased_on: "2026-12-19", category: "Compras" })).toMatchObject({ end_month: DEZ, due_day: 19, paid: true });
    expect(fromFixed({ id: "f", name: "Luz", category: "Contas da casa", amount: 210, due_day: 14, varies: true }, DEZ)).toMatchObject({ end_month: null, varies: true });
  });
  it("dívida só vai se for minha, com as parcelas que faltam", () => {
    const debt = { id: "d", type: "i_owe", debt_name: "Sofá", person_name: "Ana", is_paid: false, is_installment: true, installment_value: 200, total_installments: 6, current_installment: 3, total_value: 1200, payment_date: "2027-01-15" };
    expect(fromDebt(debt, DEZ)).toMatchObject({ amount: 200, due_day: 15, start_month: "2027-01-01", end_month: "2027-04-01" });
    expect(fromDebt({ ...debt, is_installment: false }, DEZ)).toMatchObject({ amount: 1200, start_month: "2027-01-01", end_month: "2027-01-01" });
    expect(fromDebt({ ...debt, type: "they_owe" }, DEZ)).toBeNull();
  });
  it("investimento vai para Patrimônio e tarefa com dia para o Calendário", () => {
    const petr = { name: "PETR4", type: "acao", institution: null, ticker: "PETR4", quantity: 10, avg_price: 30, invested_amount: 300, current_amount: 300, rate_mode: null, rate_value: null, start_date: null, maturity_date: null, id: "x", user_id: "eu" };
    const offer = fromInvestment(petr, 368.504);
    expect(offer).toMatchObject({ to: "wealth", item: { current_amount: 368.5, quantity: 10 } });
    expect(offer).not.toHaveProperty("item.user_id");
    expect(fromInvestment(petr, 0)).toBeNull();
    expect(fromTask({ title: " Dentista ", description: "", due_date: "2026-12-30", completed: false })).toEqual({ to: "calendar", item: { title: "Dentista", starts_on: "2026-12-30", note: null } });
    expect(fromTask({ title: "Dentista", description: null, due_date: null, completed: false })).toBeNull();
  });
  it("a linha da lista carrega a conta até o menu do botão direito", () => {
    const bill = fromFixed({ id: "f", name: 'Luz "nova"', category: "Contas da casa", amount: 210, due_day: 14, varies: true }, DEZ);
    const li = document.createElement("li"), inner = document.createElement("span");
    li.setAttribute("data-couple", coupleCtx(bill)["data-couple"]!); li.append(inner);
    expect(readCtx(inner)).toEqual({ to: "bills", items: [bill] });
    expect(coupleCtx(null)).toEqual({});
  });
  it("não pergunta o que não tem valor", () => {
    const seen = vi.fn(), off = onCoupleOffer(seen);
    offerToCouple(fromFixed({ id: "f", name: "Luz", category: "", amount: 0, due_day: 14, varies: false }, DEZ), null);
    expect(seen).not.toHaveBeenCalled();
    offerToCouple(fromFixed({ id: "f", name: "Luz", category: "", amount: 9, due_day: 14, varies: false }, DEZ));
    expect(seen).toHaveBeenCalledTimes(1);
    off();
  });
});
