import { describe, expect, it } from "vitest";
import { billsUntil, cashOf, drawsIncome, fixedDue, openBills, openReceivables, swapBalance, withdrawable } from "./business";
import { sampleBusiness } from "./businessSample";

const T = "2027-06-18", d = sampleBusiness();

describe("caixa e valor para retirar", () => {
  it("caixa, contas e livre batem com a tela aprovada", () => {
    expect(cashOf(d, T)).toBe(4861.8);
    expect(withdrawable(d, T)).toEqual({ cash: 4861.8, bills: 1310.45, until: "2027-06-30", reserve: 1200, owed: 134.6, free: 2216.75, missing: 0 });
    expect(openReceivables(d, T)).toMatchObject({ total: 4710, lateTotal: 740 });
  });
  it("falta dinheiro: livre é zero e diz quanto falta", () => {
    expect(withdrawable({ ...d, profile: { ...d.profile, reserve: 5000 } }, T)).toMatchObject({ free: 0, missing: 1583.25 });
  });
  it("no fim do mês olha 7 dias à frente", () => {
    expect(billsUntil("2027-06-18")).toBe("2027-06-30");
    expect(billsUntil("2027-06-30")).toBe("2027-07-07");
    const rent = { ...d.fixed[0], id: "r", due_day: 1, business_day: false, start_month: "2027-07", end_month: null };
    expect(openBills({ ...d, fixed: [rent], entries: [] }, "2027-06-30").map((b) => b.due_on)).toEqual(["2027-07-01"]);
  });
  it("dia 31 vence no último dia; imposto no domingo passa para segunda", () => {
    expect(fixedDue({ due_day: 31, business_day: false }, "2027-02")).toBe("2027-02-28");
    expect(fixedDue({ due_day: 20, business_day: true }, "2027-06")).toBe("2027-06-21");
  });
  it("acertar a conta errada não muda o valor livre", () => {
    const settled = { ...d, swaps: d.swaps.map((s) => ({ ...s, settled_on: T })) };
    expect(cashOf(settled, T)).toBe(4727.2);
    expect(withdrawable(settled, T).free).toBe(2216.75);
  });
  it("se você deve ao negócio, isso não aumenta o que dá para retirar", () => {
    const swaps = d.swaps.filter((s) => s.payer === "business");
    expect(swapBalance(swaps)).toBe(-47.9);
    expect(withdrawable({ ...d, swaps }, T).owed).toBe(0);
  });
  it("retirada vira renda, menos quando já é a renda cadastrada", () => {
    expect(drawsIncome(d, T)).toEqual({ total: 1800, received: 1800, pending: 0 });
    expect(drawsIncome({ ...d, profile: { ...d.profile, same_income: true } }, T)).toBeNull();
    expect(drawsIncome(null, T)).toBeNull();
    expect(drawsIncome(d, "2027-07-02")).toBeNull();
  });
  it("conta atrasada continua em aberto; conta fixa anterior ao saldo não aparece", () => {
    const old = { ...d.entries.find((e) => e.kind === "out" && !e.paid_on)!, id: "o", due_on: "2027-05-02" };
    expect(openBills({ ...d, entries: [old], fixed: [] }, T)[0]).toMatchObject({ due_on: "2027-05-02", late: true });
    const f = { ...d.fixed[0], id: "f", due_day: 10, start_month: "2027-01" };
    expect(openBills({ ...d, entries: [], fixed: [f], profile: { ...d.profile, start_on: "2027-06-12" } }, T)).toEqual([]);
  });
  it("conta fixa encerrada para no último mês; paga some", () => {
    const f = { ...d.fixed[0], id: "f", due_day: 5, business_day: false, start_month: "2027-06", end_month: "2027-06" };
    const open = openBills({ ...d, entries: [], fixed: [f] }, "2027-08-10");
    expect(open.map((b) => b.month)).toEqual(["2027-06"]);
    const paid = { ...d.entries[0], kind: "out" as const, fixed_id: "f", fixed_month: "2027-06", paid_on: "2027-06-05" };
    expect(openBills({ ...d, entries: [paid], fixed: [f] }, "2027-08-10")).toEqual([]);
  });
  it("o exemplo em outra data mantém o caixa", () => {
    for (const day of ["2026-12-26", "2027-01-03", "2027-03-31"]) expect(cashOf(sampleBusiness(day), day)).toBe(4861.8);
  });
});
