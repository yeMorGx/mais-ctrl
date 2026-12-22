import { describe, expect, it } from "vitest";
import { buildRecap, recapInvite, recapOpen, type RecapSnapshot } from "./recap";
import { sampleYear } from "./recapSample";

const sub = (id: string, value: number) => ({ id, name: id, value, frequency: "monthly", renewal_date: "2027-01-05" });
const salary = { work: "clt", pays: [{ amount: 1000, when: { on: "fifth" } }], varies: false, months: { "2027-02": 1500 } };
const cdb = (invested: number, now: number) => ({ id: "c", name: "CDB", type: "cdb", institution: null, ticker: null, quantity: null, avg_price: null, invested_amount: invested, current_amount: now, rate_mode: null, rate_value: null, start_date: "2026-01-01", maturity_date: null });
const year: RecapSnapshot[] = [
  { month: "2027-02-01", data: { salary, subscriptions: [sub("a", 30)], investments: [cdb(700, 720)] } },
  { month: "2027-01-01", data: { salary, subscriptions: [sub("a", 20), sub("b", 50)], investments: [cdb(500, 510)] } },
  { month: "2027-03-01", data: { subscriptions: [sub("a", 30)], investments: [cdb(600, 640)], trades: [{ investment_id: "x", side: "buy", traded_on: "2027-03-02", quantity: 2, price: 50, fees: 1 }] } },
  { month: "2026-12-01", data: { subscriptions: [sub("z", 999)] } },
];

describe("recap do ano", () => {
  const r = buildRecap(year, 2027);
  it("soma só o ano pedido e acha o mês mais caro e o mais barato", () => {
    expect(r.spent.total).toBe(130);
    expect([r.spent.most, r.spent.least]).toEqual([{ month: "2027-01-01", total: 70 }, { month: "2027-03-01", total: 30 }]);
  });
  it("mês aberto não vira o mais barato", () => {
    const open = buildRecap([...year, { month: "2027-04-01", data: { subscriptions: [sub("a", 5)] } }], 2027, "2027-04");
    expect([open.spent.total, open.spent.least?.month]).toEqual([135, "2027-03-01"]);
  });
  it("acha aumento de preço e cancelamento", () => {
    expect(r.subs.raised).toMatchObject({ name: "a", from: 20, to: 30 });
    expect(r.subs.cancelled).toEqual({ names: ["b"], monthly: 50 });
  });
  it("economia usa só os meses com renda", () => expect(r.saved).toEqual({ total: 2400, income: 2500, pct: 96, months: 2, positive: 2 }));
  it("investido: aporte menos resgate, mais compras; o que já existia antes não conta", () => expect(r.invested).toEqual({ total: 201, from: 510, to: 640 }));
  it("ano vazio não quebra", () => expect(buildRecap([], 2027)).toMatchObject({ charges: 0, saved: null, invested: null, dreams: null, purchases: null, spent: { total: 0, most: null } }));
  it("assinatura dentro da fatura do cartão conta em assinaturas, sem somar duas vezes no total", () => {
    const x = buildRecap([{ month: "2027-01-01", data: { subscriptions: [{ ...sub("a", 20), card_id: "k" }], bills: [{ id: "1", card_id: "k", card_name: "Nu", reference_month: "2027-01-01", amount: 100, due_date: null, is_paid: true }] } }], 2027);
    expect([x.spent.total, x.subs.total]).toEqual([100, 20]);
  });
  it("abre e some nas datas", () => {
    expect([recapOpen(new Date(2027, 11, 14, 23)), recapOpen(new Date(2027, 11, 15))]).toEqual([false, true]);
    expect(recapInvite(new Date(2028, 1, 1))).toBe(false);
  });
  it("o ano de exemplo preenche todas as telas", () => {
    const s = buildRecap(sampleYear());
    expect(s.months).toHaveLength(12);
    for (const v of [s.purchases, s.saved, s.invested, s.dreams, s.subs.raised, s.subs.cancelled]) expect(v).not.toBeNull();
  });
});
