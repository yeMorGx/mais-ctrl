import { describe, expect, it } from "vitest";
import type { Valued } from "./investments";
import { addMonths, evolution, incomeOf, last12Return, oversold, positionAt, priceAt, resultOf, type Trade } from "./wallet";

let n = 0;
const trade = (side: "buy" | "sell", traded_on: string, quantity: number, price: number, fees = 0): Trade => ({ id: `t${n++}`, investment_id: "a", side, traded_on, quantity, price, fees, estimated: false });
const asset = (p: Partial<Valued> = {}): Valued => ({
  id: "a", name: "VGHF11", type: "fii", institution: null, ticker: "VGHF11", quantity: 10, avg_price: 10, invested_amount: 100, current_amount: 0,
  rate_mode: null, rate_value: null, start_date: null, maturity_date: null, value: 120, source: "quote", quote: null, ...p,
});
const pt = (iso: string, c: number) => ({ t: Date.parse(`${iso}T15:00:00Z`), c });
const today = "2026-12-21";

describe("posição", () => {
  it("calcula preço médio com taxas", () => {
    const p = positionAt([trade("buy", "2026-01-10", 10, 10, 1), trade("buy", "2026-02-10", 10, 20)]);
    expect(p).toEqual({ qty: 20, cost: 301, realized: 0, bought: 301 });
  });
  it("venda não muda o preço médio e gera lucro realizado", () => {
    const p = positionAt([trade("buy", "2026-01-10", 10, 10), trade("sell", "2026-03-10", 4, 15, 2)]);
    expect([p.qty, p.cost, p.realized]).toEqual([6, 60, 18]);
  });
  it("vender tudo zera, e comprar no mesmo dia vem antes de vender", () => {
    expect(positionAt([trade("sell", "2026-01-10", 10, 12), trade("buy", "2026-01-10", 10, 10)])).toMatchObject({ qty: 0, cost: 0, realized: 20 });
  });
  it("olha só até a data", () => expect(positionAt([trade("buy", "2026-01-10", 10, 10), trade("buy", "2026-06-10", 5, 10)], "2026-03-01").qty).toBe(10));
  it("acusa venda maior que o que tinha na data", () => {
    expect(oversold([trade("buy", "2026-05-10", 10, 10), trade("sell", "2026-01-10", 1, 10)])).toBe(true);
    expect(oversold([trade("buy", "2026-01-10", 0.3, 10), trade("sell", "2026-02-10", 0.1, 10), trade("sell", "2026-02-11", 0.2, 10)])).toBe(false);
  });
});

describe("proventos", () => {
  const div = (exDate: string, paymentDate: string | null, rate = 0.1) => ({ label: "Rendimento", rate, exDate, paymentDate, relatedTo: null });
  it("usa a quantidade na data com", () => {
    const trades = [trade("buy", "2026-10-15", 10, 10), trade("sell", "2026-12-01", 5, 10)];
    const r = incomeOf("X", trades, [div("2026-12-30", "2027-01-10"), div("2026-12-10", "2026-12-28"), div("2026-11-30", "2026-12-14"), div("2026-10-14", "2026-10-20")], today);
    expect(r.map((x) => [x.day, x.amount, x.paid])).toEqual([["2026-12-28", 0.5, false], ["2026-12-14", 1, true]]);
  });
  it("comprar no próprio dia da data com dá direito", () => expect(incomeOf("X", [trade("buy", "2026-11-30", 1, 1)], [div("2026-11-30", "2026-12-14")], today)).toHaveLength(1));
});

describe("evolução e rentabilidade", () => {
  it("vira o ano", () => expect([addMonths("2026-12", 1), addMonths("2026-01", -1)]).toEqual(["2027-01", "2025-12"]));
  it("preço do último pregão até o dia", () => {
    const h = [pt("2026-11-27", 9), pt("2026-12-01", 11)];
    expect([priceAt(h, "2026-11-30"), priceAt(h, "2026-11-01")]).toEqual([9, null]);
  });
  it("um ponto por mês desde a primeira compra; o mês atual usa a cotação de agora", () => {
    const trades = [trade("buy", "2026-11-05", 10, 10)];
    const e = evolution([asset()], () => trades, () => [pt("2026-11-28", 9)], today, 12);
    expect(e).toEqual([{ month: "2026-11", cost: 100, gain: -10, value: 90 }, { month: "2026-12", cost: 100, gain: 20, value: 120 }]);
  });
  it("renda fixa começa na data da aplicação e chega no valor de hoje", () => {
    const e = evolution([asset({ type: "cdb", ticker: null, quantity: null, avg_price: null, invested_amount: 1000, start_date: "2026-10-21", value: 1020, source: "estimate" })], () => [], () => undefined, today, 12);
    expect(e.map((x) => x.month)).toEqual(["2026-10", "2026-11", "2026-12"]);
    expect(e[1].gain).toBeGreaterThan(e[0].gain);
    expect(e[2]).toMatchObject({ cost: 1000, value: 1020 });
  });
  it("lucro junta valorização, vendas e proventos", () => {
    const trades = [trade("buy", "2026-01-10", 20, 10), trade("sell", "2026-03-10", 10, 12)];
    const r = resultOf([asset()], () => trades, () => [{ symbol: "X", label: "", day: "2026-05-01", amount: 5, paid: true }, { symbol: "X", label: "", day: "2027-01-01", amount: 9, paid: false }]);
    expect(r).toMatchObject({ capital: 20, realized: 20, income: 5, profit: 45, bought: 200, changePct: 20, returnPct: 22.5 });
  });
  it("12 meses só para quem investe há mais tempo que isso", () => {
    const h = [pt("2025-12-19", 8)];
    expect(last12Return([asset()], () => [trade("buy", "2026-05-10", 10, 10)], () => h, () => [], today)).toBeNull();
    // Valia 80 há um ano, vale 120 hoje, sem aportes: 50%.
    expect(last12Return([asset()], () => [trade("buy", "2025-01-10", 10, 10)], () => h, () => [], today)).toBeCloseTo(50, 6);
  });
});
